import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../../lib/customer-auth';

export const prerender = false;

// PUT /api/customer/addresses/[id]
export const PUT: APIRoute = async ({ params, request, locals }) => {
  const addressId = Number(params.id);
  if (!addressId || isNaN(addressId)) {
    return new Response(JSON.stringify({ success: false, error: 'Invalid address ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
  const db = runtimeEnv.DB;

  const session = await getCustomerSession(request, db);
  if (!session || !db) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Verify ownership (IDOR prevention)
  const existing: any = await db.prepare(
    'SELECT id, is_default FROM customer_addresses WHERE id = ? AND customer_id = ?'
  ).bind(addressId, session.customer.id).first();

  if (!existing) {
    return new Response(JSON.stringify({ success: false, error: 'Address not found or unauthorized' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ success: false, error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const {
    recipient_name,
    phone,
    address_line1,
    address_line2,
    landmark,
    city,
    state,
    pincode,
    country = 'India',
    is_default
  } = body;

  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : '';

  try {
    if (is_default) {
      await db.prepare(
        'UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?'
      ).bind(session.customer.id).run();
    }

    await db.prepare(`
      UPDATE customer_addresses SET
        recipient_name = COALESCE(?, recipient_name),
        phone = CASE WHEN ? != '' THEN ? ELSE phone END,
        address_line1 = COALESCE(?, address_line1),
        address_line2 = ?,
        landmark = ?,
        city = COALESCE(?, city),
        state = COALESCE(?, state),
        pincode = COALESCE(?, pincode),
        country = COALESCE(?, country),
        is_default = CASE WHEN ? IS NOT NULL THEN ? ELSE is_default END,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND customer_id = ?
    `).bind(
      recipient_name?.trim() || null,
      cleanPhone,
      cleanPhone,
      address_line1?.trim() || null,
      address_line2?.trim() || null,
      landmark?.trim() || null,
      city?.trim() || null,
      state?.trim() || null,
      pincode?.trim() || null,
      country?.trim() || null,
      is_default !== undefined ? (is_default ? 1 : 0) : null,
      is_default !== undefined ? (is_default ? 1 : 0) : null,
      addressId,
      session.customer.id
    ).run();

    return new Response(JSON.stringify({
      success: true,
      message: 'Address updated successfully'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Update address error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to update address' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// DELETE /api/customer/addresses/[id]
export const DELETE: APIRoute = async ({ params, request, locals }) => {
  const addressId = Number(params.id);
  if (!addressId || isNaN(addressId)) {
    return new Response(JSON.stringify({ success: false, error: 'Invalid address ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
  const db = runtimeEnv.DB;

  const session = await getCustomerSession(request, db);
  if (!session || !db) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const existing: any = await db.prepare(
      'SELECT id, is_default FROM customer_addresses WHERE id = ? AND customer_id = ?'
    ).bind(addressId, session.customer.id).first();

    if (!existing) {
      return new Response(JSON.stringify({ success: false, error: 'Address not found or unauthorized' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await db.prepare('DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?').bind(addressId, session.customer.id).run();

    // If was default, promote next address to default
    if (existing.is_default === 1) {
      await db.prepare(`
        UPDATE customer_addresses 
        SET is_default = 1 
        WHERE id = (SELECT id FROM customer_addresses WHERE customer_id = ? ORDER BY id DESC LIMIT 1)
      `).bind(session.customer.id).run();
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Address deleted successfully'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Delete address error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to delete address' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
