import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// GET /api/admin/orders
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

  const url = new URL(request.url);
  const status = url.searchParams.get('status') || '';

  let sql = 'SELECT * FROM orders';
  const binds: any[] = [];

  if (status) {
    sql += ' WHERE status = ?';
    binds.push(status);
  }

  sql += ' ORDER BY created_at DESC LIMIT 100';

  try {
    const { results } = await db.prepare(sql).bind(...binds).all();
    return new Response(JSON.stringify({ orders: results || [] }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PATCH /api/admin/orders (Update status and notes)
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
    const { id, status, tracking_number } = await request.json();
    if (!id || !status) {
      return new Response(JSON.stringify({ error: 'Order ID and status required' }), { status: 400 });
    }

    await db.prepare(`
      UPDATE orders 
      SET status = ?, notes = COALESCE(?, notes), updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(status, tracking_number ? `Tracking: ${tracking_number}` : null, id).run();

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
