import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';

interface Env {
  DB?: D1Database;
  ADMIN_TOKEN?: string;
}

export const prerender = false;

/**
 * Google Sheets Bulk Sync endpoint
 * CRITICAL RULE: NEVER use INSERT OR REPLACE (it wipes images_json and description_html).
 * We strictly use SQLite UPSERT:
 * INSERT INTO products (id, slug, name, category, base_type, price_inr, sale_price_inr, in_stock, attributes_json)
 * VALUES (...)
 * ON CONFLICT(id) DO UPDATE SET
 *   name = excluded.name,
 *   price_inr = excluded.price_inr,
 *   sale_price_inr = excluded.sale_price_inr,
 *   in_stock = excluded.in_stock,
 *   attributes_json = excluded.attributes_json
 */
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = (locals as any).runtime?.env as Env || {};
    const adminToken = request.headers.get('X-Admin-Token');
    const expectedToken = runtimeEnv.ADMIN_TOKEN || 'REDACTED_ADMIN_TOKEN';

    if (!adminToken || adminToken !== expectedToken) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid X-Admin-Token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const db = runtimeEnv.DB;
    if (!db) {
      return new Response(JSON.stringify({ error: 'Database binding (DB) not available' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const payload = await request.json();
    const rows = payload.products || payload.rows || payload;

    if (!Array.isArray(rows) || rows.length === 0) {
      return new Response(JSON.stringify({ error: 'Payload must contain a non-empty array of products' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let updatedCount = 0;

    for (const row of rows) {
      const id = parseInt(row.id, 10);
      if (!id) continue;

      const name = String(row.name || '').trim();
      const slug = String(row.slug || `p-${id}`).trim();
      const category = String(row.category || 'Hair Systems').trim();
      const baseType = String(row.base_type || 'Lace').trim();
      const priceInr = parseInt(row.price_inr || '4999', 10);
      const salePriceInr = row.sale_price_inr ? parseInt(row.sale_price_inr, 10) : null;
      const inStock = (row.in_stock === true || row.in_stock === 1 || String(row.in_stock).toLowerCase() === 'true' || String(row.in_stock).toLowerCase() === 'on') ? 1 : 0;
      
      let attributesJson = '{}';
      if (typeof row.attributes === 'object') {
        attributesJson = JSON.stringify(row.attributes);
      } else if (typeof row.attributes_json === 'string') {
        attributesJson = row.attributes_json;
      }

      // Safe Upsert Query preserving images_json and description_html
      await db.prepare(`
        INSERT INTO products (id, slug, name, category, base_type, price_inr, sale_price_inr, in_stock, attributes_json)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          price_inr = excluded.price_inr,
          sale_price_inr = excluded.sale_price_inr,
          in_stock = excluded.in_stock,
          attributes_json = excluded.attributes_json
      `).bind(id, slug, name, category, baseType, priceInr, salePriceInr, inStock, attributesJson).run();

      updatedCount++;
    }

    return new Response(JSON.stringify({
      success: true,
      updated_count: updatedCount,
      message: `Successfully synchronized ${updatedCount} products via non-destructive UPSERT.`
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
