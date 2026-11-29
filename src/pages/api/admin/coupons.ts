import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// GET /api/admin/coupons
export const GET: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  try {
    const { results } = await db.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
    return new Response(JSON.stringify({ coupons: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// POST /api/admin/coupons (Create coupon)
export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  try {
    const { code, discount_type, discount_value, min_cart_inr, max_discount_inr, valid_until } = await request.json();
    if (!code || !discount_type || !discount_value) {
      return new Response(JSON.stringify({ error: 'Code, type, and value are required' }), { status: 400 });
    }

    const cleanCode = code.toUpperCase().trim();

    await db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_cart_inr, max_discount_inr, valid_until, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).bind(
      cleanCode,
      discount_type,
      Number(discount_value),
      Number(min_cart_inr || 0),
      max_discount_inr ? Number(max_discount_inr) : null,
      valid_until || null
    ).run();

    return new Response(JSON.stringify({ success: true }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PATCH /api/admin/coupons (Toggle active status)
export const PATCH: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  try {
    const { id, is_active } = await request.json();
    if (!id || is_active === undefined) {
      return new Response(JSON.stringify({ error: 'ID and is_active required' }), { status: 400 });
    }

    await db.prepare('UPDATE coupons SET is_active = ? WHERE id = ?').bind(is_active ? 1 : 0, id).run();

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
