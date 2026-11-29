import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../lib/customer-auth';

export const prerender = false;

// GET /api/customer/wishlist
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
      SELECT 
        w.id as wishlist_id,
        w.product_id,
        w.created_at as added_at,
        p.name,
        p.slug,
        p.price_inr,
        p.sale_price_inr,
        p.base_type,
        p.department,
        p.images_json,
        p.in_stock,
        p.availability_status
      FROM customer_wishlist w
      JOIN products p ON w.product_id = p.id
      WHERE w.customer_id = ?
      ORDER BY w.id DESC
    `).bind(session.customer.id).all();

    const formatted = (results || []).map((row: any) => {
      let images: string[] = [];
      try {
        images = typeof row.images_json === 'string' ? JSON.parse(row.images_json) : (row.images_json || []);
      } catch {
        images = [];
      }
      return {
        wishlist_id: row.wishlist_id,
        product_id: row.product_id,
        name: row.name,
        slug: row.slug,
        price_inr: row.price_inr,
        sale_price_inr: row.sale_price_inr,
        base_type: row.base_type,
        department: row.department,
        image_url: images[0] || null,
        in_stock: row.in_stock,
        availability_status: row.availability_status,
        added_at: row.added_at
      };
    });

    return new Response(JSON.stringify({
      success: true,
      items: formatted
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Fetch wishlist error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to fetch wishlist' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

// POST /api/customer/wishlist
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

  const productId = Number(body.product_id);
  if (!productId || isNaN(productId)) {
    return new Response(JSON.stringify({ success: false, error: 'Valid product_id is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    // Check product exists
    const prod: any = await db.prepare('SELECT id, name FROM products WHERE id = ?').bind(productId).first();
    if (!prod) {
      return new Response(JSON.stringify({ success: false, error: 'Product does not exist' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Insert or ignore to prevent duplicate wishlist rows
    await db.prepare(`
      INSERT OR IGNORE INTO customer_wishlist (customer_id, product_id)
      VALUES (?, ?)
    `).bind(session.customer.id, productId).run();

    return new Response(JSON.stringify({
      success: true,
      message: `Added "${prod.name}" to your wishlist`
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Add to wishlist error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to update wishlist' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
