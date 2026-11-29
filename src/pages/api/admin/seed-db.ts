import type { APIRoute } from 'astro';
import catalogData from '../../skyhair_catalog.json';
import type { D1Database } from '@cloudflare/workers-types';
import { verifyAdminSession } from '../../lib/admin-auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database binding env.DB not found' }), { status: 500 });
  }

  try {
    // 1. Create tables
    await db.exec(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY,
        category_id TEXT UNIQUE NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY,
        sku TEXT UNIQUE NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        product_type TEXT NOT NULL DEFAULT 'simple',
        category TEXT NOT NULL,
        category_slug TEXT,
        department TEXT NOT NULL,
        base_type TEXT NOT NULL DEFAULT 'Lace',
        base_construction TEXT,
        price_inr INTEGER NOT NULL,
        sale_price_inr INTEGER,
        currency TEXT NOT NULL DEFAULT 'INR',
        short_description TEXT,
        description_html TEXT,
        publication_status TEXT NOT NULL DEFAULT 'published',
        availability_status TEXT NOT NULL DEFAULT 'available',
        inventory_status TEXT NOT NULL DEFAULT 'in_stock',
        in_stock INTEGER NOT NULL DEFAULT 1,
        is_featured INTEGER NOT NULL DEFAULT 0,
        average_rating REAL NOT NULL DEFAULT 0.0,
        review_count INTEGER NOT NULL DEFAULT 0,
        attributes_json TEXT NOT NULL DEFAULT '{}',
        images_json TEXT NOT NULL DEFAULT '[]',
        version INTEGER NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS product_variants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        parent_id INTEGER NOT NULL,
        parent_sku TEXT NOT NULL,
        variant_sku TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        price_inr INTEGER NOT NULL,
        sale_price_inr INTEGER,
        size TEXT,
        color TEXT,
        hair_length TEXT,
        density TEXT,
        stock_quantity INTEGER NOT NULL DEFAULT 10,
        is_available INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        total_inr INTEGER NOT NULL,
        subtotal_inr INTEGER NOT NULL DEFAULT 0,
        discount_inr INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        payment_method TEXT NOT NULL DEFAULT 'COD',
        items_json TEXT NOT NULL DEFAULT '[]',
        notes TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        discount_type TEXT NOT NULL DEFAULT 'PERCENT',
        discount_value INTEGER NOT NULL,
        min_cart_inr INTEGER NOT NULL DEFAULT 0,
        max_discount_inr INTEGER,
        valid_until TEXT,
        is_active INTEGER NOT NULL DEFAULT 1
      );
    `);

    // 2. Populate 108 products from catalogData
    const items = catalogData as any[];
    const productStatements: any[] = [];
    const variantStatements: any[] = [];

    for (let i = 0; i < items.length; i++) {
      const p = items[i];
      const p_id = p.id;
      const name = p.name || '';
      const slug = p.slug || `product-${p_id}`;
      const sku = (p.sku && p.sku.trim()) ? p.sku.trim() : `SKU-${p_id}`;

      const rawCats = p.categories || [];
      const catSlugs: string[] = rawCats.map((c: any) => c.slug);
      const pname = name.toLowerCase();

      let category_slug = 'lace-hair-patches';
      let category = 'Lace Hair Patches for Men';
      let department = 'men-hair-patches';
      let base_type = 'Lace';
      let base_construction = 'French Lace';

      if (
        catSlugs.includes('hair-patch-tapes-glues-removers') || 
        catSlugs.includes('hair-beauty-accessories') ||
        pname.includes('tape') || pname.includes('glue') || pname.includes('remover') || pname.includes('walker') || pname.includes('stand')
      ) {
        department = 'accessories';
        category_slug = 'hair-patch-tapes-glues-removers';
        category = 'Hair Patch Tapes, Glues & Removers';
        base_type = 'Accessory';
        base_construction = 'Accessory';
      } else if (
        catSlugs.includes('women-hair-wigs') || 
        catSlugs.includes('women-hair-toppers') || 
        catSlugs.includes('women-hair-extensions') || 
        catSlugs.includes('women-extensions') ||
        pname.includes('women') || pname.includes('topper') || pname.includes('strand')
      ) {
        department = 'women-hair';
        category_slug = catSlugs.includes('women-hair-wigs') ? 'women-hair-wigs' : 'women-hair-extensions';
        category = catSlugs.includes('women-hair-wigs') ? 'Women Hair Wigs' : 'Women Real Hair Extensions';
        base_type = 'Wig';
        base_construction = 'Women Hair System';
      } else if (catSlugs.includes('skin-base-hair-patches') || pname.includes('skin') || pname.includes('pu') || pname.includes('miracle')) {
        base_type = 'Skin';
        category_slug = 'skin-base-hair-patches';
        category = 'Skin Base Men Hair Patches';
        base_construction = 'Poly Skin';
      } else if (catSlugs.includes('monofilament-hair-patches') || pname.includes('mono') || pname.includes('filament')) {
        base_type = 'Monofilament';
        category_slug = 'monofilament-hair-patches';
        category = 'Monofilament Men Hair Patches';
        base_construction = 'Fine Mono';
      }

      const prices = p.prices || {};
      const price_inr = parseInt(prices.regular_price || prices.price || '4999', 10);
      const sale_price_inr = (prices.sale_price && parseInt(prices.sale_price, 10) < price_inr) 
        ? parseInt(prices.sale_price, 10) 
        : null;

      const attrDict: Record<string, string[]> = {};
      for (const a of (p.attributes || [])) {
        const rawName = a.name ? a.name.trim() : '';
        let aname = rawName;
        if (rawName.toLowerCase() === 'size') aname = 'Size';
        else if (rawName.toLowerCase() === 'color') aname = 'Color';
        else if (rawName.toLowerCase() === 'density') aname = 'Density';
        const terms = (a.terms || []).map((t: any) => (t.name || '').trim().replace(/&amp;/g, '&')).filter(Boolean);
        if (aname && terms.length) attrDict[aname] = terms;
      }

      if (department === 'men-hair-patches') {
        if (!attrDict['Size']) attrDict['Size'] = ['8x6', '9x6', '10x8'];
        if (!attrDict['Color']) attrDict['Color'] = ['Black', 'Dark Brown'];
        if (!attrDict['Density']) attrDict['Density'] = ['Medium (120%)'];
      }

      const images = (p.images || []).map((img: any) => img.src).filter(Boolean);

      productStatements.push(
        db.prepare(`
          INSERT OR REPLACE INTO products (
            id, sku, slug, name, category, category_slug, department,
            base_type, base_construction, price_inr, sale_price_inr,
            short_description, description_html, images_json, attributes_json,
            publication_status, availability_status, in_stock, is_featured, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', 'available', 1, ?, 1)
        `).bind(
          p_id, sku, slug, name, category, category_slug, department,
          base_type, base_construction, price_inr, sale_price_inr,
          p.short_description ? p.short_description.replace(/<[^>]+>/g, '').trim() : '',
          p.description || '',
          JSON.stringify(images),
          JSON.stringify(attrDict),
          i < 12 ? 1 : 0
        )
      );

      // Generate variant rows
      const sizes = attrDict['Size'] || ['Standard'];
      const colors = attrDict['Color'] || ['Natural Black'];
      let vCount = 1;
      for (const sz of sizes) {
        for (const cl of colors) {
          variantStatements.push(
            db.prepare(`
              INSERT OR REPLACE INTO product_variants (
                parent_id, parent_sku, variant_sku, title,
                price_inr, sale_price_inr, size, color, stock_quantity, is_available
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 10, 1)
            `).bind(
              p_id, sku, `${sku}-V${vCount++}`, `${sz} ${cl}`.trim(),
              price_inr, sale_price_inr, sz, cl
            )
          );
        }
      }
    }

    // Insert products in chunks of 25 (D1 batch limit safety)
    const chunkSize = 25;
    for (let i = 0; i < productStatements.length; i += chunkSize) {
      await db.batch(productStatements.slice(i, i + chunkSize));
    }

    // Insert variants in chunks of 50
    for (let i = 0; i < variantStatements.length; i += chunkSize) {
      await db.batch(variantStatements.slice(i, i + chunkSize));
    }

    // Add sample active coupon SHAMIM10
    await db.prepare(`
      INSERT OR REPLACE INTO coupons (code, discount_type, discount_value, min_cart_inr, is_active)
      VALUES ('SHAMIM10', 'PERCENT', 10, 999, 1)
    `).run();

    return new Response(JSON.stringify({
      success: true,
      seeded_products: productStatements.length,
      seeded_variants: variantStatements.length
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message, stack: err.stack }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
