import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// GET /api/admin/products/[id] (Full product details + variants)
export const GET: APIRoute = async ({ params, request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  const id = Number(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid product ID' }), { status: 400 });
  }

  try {
    const product = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
    if (!product) {
      return new Response(JSON.stringify({ error: 'Product not found' }), { status: 404 });
    }

    const { results: variants } = await db.prepare('SELECT * FROM product_variants WHERE parent_id = ? ORDER BY id ASC').bind(id).all();

    return new Response(JSON.stringify({
      product,
      variants: variants || []
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PUT /api/admin/products/[id] (Atomic update with batch sync of variants and images)
export const PUT: APIRoute = async ({ params, request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  const id = Number(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid product ID' }), { status: 400 });
  }

  try {
    const data = await request.json();
    const {
      name,
      slug,
      sku,
      category,
      category_slug,
      department,
      base_type,
      base_construction,
      price_inr,
      sale_price_inr,
      short_description,
      description_html,
      images,
      attributes,
      variants = []
    } = data;

    const imagesJson = JSON.stringify(images || []);
    const attributesJson = JSON.stringify(attributes || {});

    // Prepare atomic D1 batch statements
    const batchStmts: any[] = [];

    // 1. Update product row with incremented version
    batchStmts.push(
      db.prepare(`
        UPDATE products SET
          name = ?, slug = ?, sku = ?, category = ?, category_slug = ?,
          department = ?, base_type = ?, base_construction = ?,
          price_inr = ?, sale_price_inr = ?,
          short_description = ?, description_html = ?,
          images_json = ?, attributes_json = ?,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(
        name, slug, sku, category, category_slug,
        department, base_type, base_construction,
        Number(price_inr), sale_price_inr ? Number(sale_price_inr) : null,
        short_description || '', description_html || '',
        imagesJson, attributesJson,
        id
      )
    );

    // 2. Clear old variants and re-insert new matrix
    batchStmts.push(
      db.prepare('DELETE FROM product_variants WHERE parent_id = ?').bind(id)
    );

    if (Array.isArray(variants)) {
      variants.forEach((v: any, idx: number) => {
        batchStmts.push(
          db.prepare(`
            INSERT INTO product_variants (
              parent_id, parent_sku, variant_sku, title,
              price_inr, sale_price_inr, size, color, hair_length, density, stock_quantity, is_available
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            id,
            sku,
            v.variant_sku || `${sku}-V${idx + 1}`,
            v.title || `${v.size || ''} ${v.color || ''}`.trim() || 'Default',
            Number(v.price_inr || price_inr),
            v.sale_price_inr ? Number(v.sale_price_inr) : null,
            v.size || null,
            v.color || null,
            v.hair_length || null,
            v.density || null,
            Number(v.stock_quantity ?? 10),
            v.is_available ?? 1
          )
        );
      });
    }

    // Execute atomic batch
    await db.batch(batchStmts);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// DELETE /api/admin/products/[id] (Soft Delete: publication_status = 'archived')
export const DELETE: APIRoute = async ({ params, request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  const id = Number(params.id);
  if (!id) {
    return new Response(JSON.stringify({ error: 'Invalid product ID' }), { status: 400 });
  }

  try {
    await db.prepare(`
      UPDATE products 
      SET publication_status = 'archived', 
          availability_status = 'unavailable', 
          in_stock = 0,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(id).run();

    await db.prepare('UPDATE product_variants SET is_available = 0 WHERE parent_id = ?').bind(id).run();

    return new Response(JSON.stringify({ success: true, archived: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
