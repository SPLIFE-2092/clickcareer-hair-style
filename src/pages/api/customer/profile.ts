import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../lib/customer-auth';

export const prerender = false;

// GET /api/customer/profile
export const GET: APIRoute = async ({ request, locals }) => {
  const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
  const db = runtimeEnv.DB;

  const session = await getCustomerSession(request, db);
  if (!session) {
    return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({
    success: true,
    profile: session.customer
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
};

// PUT /api/customer/profile
export const PUT: APIRoute = async ({ request, locals }) => {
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

  const { name, phone } = body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return new Response(JSON.stringify({ success: false, error: 'Name is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : null;

  try {
    await db.prepare(`
      UPDATE customers 
      SET name = ?, phone = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(name.trim(), cleanPhone, session.customer.id).run();

    return new Response(JSON.stringify({
      success: true,
      profile: {
        ...session.customer,
        name: name.trim(),
        phone: cleanPhone
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Update profile error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to update profile' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
