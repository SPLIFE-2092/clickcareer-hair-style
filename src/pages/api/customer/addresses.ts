import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../lib/customer-auth';

export const prerender = false;

// GET /api/customer/addresses
export const GET: APIRoute = async ({ request, locals }) => {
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
    const { results } = await db.prepare(`
      SELECT * FROM customer_addresses 
      WHERE customer_id = ? 
      ORDER BY is_default DESC, id DESC
    `).bind(session.customer.id).all();

    return new Response(JSON.stringify({
      success: true,
      addresses: results || []
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: 'Failed to fetch addresses' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/customer/addresses
export const POST: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
  const db = runtimeEnv.DB;

  const session = await getCustomerSession(request, db);
  if (!session || !db) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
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

  if (!recipient_name || !recipient_name.trim()) {
    return new Response(JSON.stringify({ success: false, error: 'Recipient name is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : '';
  if (cleanPhone.length < 10) {
    return new Response(JSON.stringify({ success: false, error: 'Valid 10-digit mobile number is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!address_line1 || !address_line1.trim() || !city || !city.trim() || !pincode || !pincode.trim()) {
    return new Response(JSON.stringify({ success: false, error: 'Address, city, and PIN code are required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    // Check existing address count
    const countRow: any = await db.prepare(
      'SELECT count(*) as count FROM customer_addresses WHERE customer_id = ?'
    ).bind(session.customer.id).first();

    const isFirstAddress = (countRow?.count || 0) === 0;
    const shouldBeDefault = isFirstAddress || Boolean(is_default);

    if (shouldBeDefault) {
      await db.prepare(
        'UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?'
      ).bind(session.customer.id).run();
    }

    const res = await db.prepare(`
      INSERT INTO customer_addresses (
        customer_id, recipient_name, phone, address_line1, address_line2,
        landmark, city, state, pincode, country, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      session.customer.id,
      recipient_name.trim(),
      cleanPhone,
      address_line1.trim(),
      address_line2?.trim() || null,
      landmark?.trim() || null,
      city.trim(),
      state?.trim() || 'India',
      pincode.trim(),
      country.trim() || 'India',
      shouldBeDefault ? 1 : 0
    ).run();

    return new Response(JSON.stringify({
      success: true,
      id: res.meta?.last_row_id,
      message: 'Address saved successfully'
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Save address error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to save address' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
