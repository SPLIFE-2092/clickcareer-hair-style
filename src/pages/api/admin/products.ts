import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// GET /api/admin/products (List with search & filter)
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
  const search = url.searchParams.get('q') || '';
  const category = url.searchParams.get('category') || '';
  const baseType = url.searchParams.get('base_type') || '';
  const stock = url.searchParams.get('stock') || '';

  let sql = `
    SELECT 
      p.id, p.sku, p.slug, p.name, p.category, p.category_name,
      COALESCE(c.slug, '') as category_slug,
      p.category_id, p.department, p.base_type, p.base_construction,
      p.price_inr, p.sale_price_inr, p.in_stock, p.publication_status, p.availability_status,
      p.images_json, p.version, p.updated_at,
      COUNT(v.id) as variant_count
    FROM products p
    LEFT JOIN categories c ON (p.category_id = c.id OR (p.category_id IS NULL AND p.category_name = c.name))
    LEFT JOIN product_variants v ON v.parent_id = p.id
    WHERE p.publication_status != 'archived'
  `;
  const binds: any[] = [];

  if (search) {
    sql += ` AND (p.name LIKE ? OR p.sku LIKE ? OR p.slug LIKE ?)`;
    const term = `%${search}%`;
    binds.push(term, term, term);
  }

  if (category) {
    sql += ` AND (c.slug = ? OR p.category_name = ? OR p.category = ?)`;
    binds.push(category, category, category);
  }

  if (baseType) {
    sql += ` AND p.base_type = ?`;
    binds.push(baseType);
  }

  if (stock === 'in_stock') {
    sql += ` AND p.in_stock = 1 AND p.availability_status = 'available'`;
  } else if (stock === 'out_of_stock') {
    sql += ` AND (p.in_stock = 0 OR p.availability_status = 'unavailable')`;
  }

  sql += ` GROUP BY p.id ORDER BY p.id DESC`;

  try {
    const stmt = db.prepare(sql).bind(...binds);
    const { results } = await stmt.all();

    const formatted = (results || []).map((p: any) => {
      let images = [];
      try {
        images = JSON.parse(p.images_json || '[]');
      } catch {
        images = [];
      }
      return {
        ...p,
        thumbnail: images[0] || '/images/placeholder.webp'
      };
    });

    return new Response(JSON.stringify({ products: formatted }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PATCH /api/admin/products (Quick inline updates for status/stock/price)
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
    const body = await request.json();
    const { id, publication_status, availability_status, in_stock, price_inr, sale_price_inr } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Product ID is required' }), { status: 400 });
    }

    const updates: string[] = ['version = version + 1', "updated_at = CURRENT_TIMESTAMP"];
    const binds: any[] = [];

    if (publication_status !== undefined) {
      updates.push('publication_status = ?');
      binds.push(publication_status);
    }
    if (availability_status !== undefined) {
      updates.push('availability_status = ?');
      binds.push(availability_status);
    }
    if (in_stock !== undefined) {
      updates.push('in_stock = ?');
      binds.push(in_stock ? 1 : 0);
    }
    if (price_inr !== undefined) {
      updates.push('price_inr = ?');
      binds.push(Number(price_inr));
    }
    if (sale_price_inr !== undefined) {
      updates.push('sale_price_inr = ?');
      binds.push(sale_price_inr === null || sale_price_inr === '' ? null : Number(sale_price_inr));
    }

    binds.push(id);
    const sql = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;
    await db.prepare(sql).bind(...binds).run();

    // If availability or stock changed, cascade to product_variants
    if (availability_status !== undefined || in_stock !== undefined) {
      const isAvailable = (availability_status !== 'unavailable' && in_stock !== 0) ? 1 : 0;
      await db.prepare('UPDATE product_variants SET is_available = ? WHERE parent_id = ?').bind(isAvailable, id).run();
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// POST /api/admin/products (Create a brand new product)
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
    const data = await request.json();
    const {
      name,
      slug,
      sku,
      category,
      category_slug,
      department = 'men-hair-patches',
      base_type = 'Lace',
      base_construction = 'French Lace',
      price_inr,
      sale_price_inr,
      short_description = '',
      description_html = '',
      images = [],
      attributes = {},
      variants = []
    } = data;

    if (!name || !price_inr) {
      return new Response(JSON.stringify({ error: 'Name and Regular Price are required' }), { status: 400 });
    }

    const cleanSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const cleanSku = sku || `SKU-${Date.now().toString().slice(-6)}`;
    const imagesJson = JSON.stringify(images);

    let finalAttributes: Record<string, string[]> = {};
    if (attributes && typeof attributes === 'object' && Object.keys(attributes).length > 0) {
      finalAttributes = { ...attributes };
    }

    if (Array.isArray(variants) && variants.length > 0) {
      const vSizes = Array.from(new Set(variants.map((v: any) => v.size?.toString().trim()).filter(Boolean))) as string[];
      const vColors = Array.from(new Set(variants.map((v: any) => v.color?.toString().trim()).filter(Boolean))) as string[];
      const vDensities = Array.from(new Set(variants.map((v: any) => v.density?.toString().trim()).filter(Boolean))) as string[];

      if (vSizes.length > 0) {
        finalAttributes['Size'] = Array.from(new Set([...(finalAttributes['Size'] || []), ...vSizes]));
      }
      if (vColors.length > 0) {
        finalAttributes['Color'] = Array.from(new Set([...(finalAttributes['Color'] || []), ...vColors]));
      }
      if (vDensities.length > 0) {
        finalAttributes['Density'] = Array.from(new Set([...(finalAttributes['Density'] || []), ...vDensities]));
      }
    }

    const effBase = base_construction || base_type;
    if (effBase && department !== 'accessories') {
      if (!finalAttributes['Base'] || finalAttributes['Base'].length === 0) {
        finalAttributes['Base'] = [effBase];
      }
    }

    const attributesJson = JSON.stringify(finalAttributes);

    let resolvedCategoryId: number | null = null;
    let resolvedCategoryName: string = category || 'Hair Systems';

    if (category_slug || category) {
      try {
        const catRow: any = await db.prepare(
          'SELECT id, name FROM categories WHERE slug = ? OR name = ? LIMIT 1'
        ).bind(category_slug || '', category || '').first();
        if (catRow) {
          resolvedCategoryId = catRow.id;
          resolvedCategoryName = catRow.name;
        }
      } catch (catErr) {
        console.warn('Category lookup failed:', catErr);
      }
    }

    const insertSql = `
      INSERT INTO products (
        name, slug, sku, category, category_id, category_name, department,
        base_type, base_construction, price_inr, sale_price_inr,
        short_description, description_html, images_json, attributes_json,
        publication_status, availability_status, inventory_status, in_stock, is_featured, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', 'available', 'in_stock', 1, 0, 1)
    `;

    const res = await db.prepare(insertSql).bind(
      name, cleanSlug, cleanSku, category || resolvedCategoryName, resolvedCategoryId, resolvedCategoryName, department,
      base_type, base_construction, Number(price_inr), sale_price_inr ? Number(sale_price_inr) : null,
      short_description, description_html, imagesJson, attributesJson
    ).run();

    const newProductId = res.meta.last_row_id;

    // Batch insert variants if provided
    if (newProductId && Array.isArray(variants) && variants.length > 0) {
      const batchStmts = variants.map((v: any, idx: number) => {
        return db.prepare(`
          INSERT INTO product_variants (
            parent_id, parent_sku, variant_sku, title,
            price_inr, sale_price_inr, size, color, hair_length, density, stock_quantity, is_available
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `).bind(
          newProductId, cleanSku, v.variant_sku || `${cleanSku}-V${idx + 1}`, v.title || `${v.size || ''} ${v.color || ''}`.trim() || 'Default',
          Number(v.price_inr || price_inr), v.sale_price_inr ? Number(v.sale_price_inr) : null,
          v.size || null, v.color || null, v.hair_length || null, v.density || null, Number(v.stock_quantity || 10)
        );
      });
      await db.batch(batchStmts);
    }

    return new Response(JSON.stringify({ success: true, id: newProductId }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
