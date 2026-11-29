import type { APIRoute } from 'astro';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';

interface Env {
  DB?: D1Database;
  MEDIA?: R2Bucket;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  ADMIN_TELEGRAM_ID?: string;
}

export const prerender = false;

async function sendTelegramMessage(token: string, chatId: string, text: string, replyMarkup?: any) {
  if (!token) return;
  const payload: any = {
    chat_id: chatId,
    text,
    parse_mode: 'Markdown'
  };
  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

async function answerCallbackQuery(token: string, callbackQueryId: string, text?: string) {
  if (!token) return;
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text })
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = ((locals as any).runtime?.env || {}) as Env;
    const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');

    // 1. Mandatory Secret Header Verification (Strict Fail-Closed)
    if (!runtimeEnv.TELEGRAM_WEBHOOK_SECRET || !secret || secret !== runtimeEnv.TELEGRAM_WEBHOOK_SECRET) {
      return new Response('Unauthorized Webhook Request', { status: 401 });
    }

    const payload = await request.json();
    const botToken = runtimeEnv.TELEGRAM_BOT_TOKEN || '';
    const adminId = runtimeEnv.ADMIN_TELEGRAM_ID || '';
    const db = runtimeEnv.DB;
    const media = runtimeEnv.MEDIA;

    if (!db) {
      return new Response('Database Unavailable', { status: 500 });
    }

    // ------------------------------------------------------------------------
    // 2. CALLBACK QUERY HANDLER (Inline Button Clicks & Pagination)
    // ------------------------------------------------------------------------
    if (payload.callback_query) {
      const cb = payload.callback_query;
      const senderId = String(cb.from?.id);
      const chatId = String(cb.message?.chat?.id);
      const data = String(cb.data || '');

      if (adminId && senderId !== adminId) {
        await answerCallbackQuery(botToken, cb.id, '⛔ Unauthorized access.');
        return new Response('OK');
      }

      const parts = data.split(':');
      const actionType = parts[0];

      // A. TOGGLE AVAILABILITY: "avail:SKU:status"
      if (actionType === 'avail') {
        const targetSku = parts[1];
        const val = parts[2];
        const isAvail = val === 'available' ? 1 : 0;

        await db.prepare(`
          UPDATE products 
          SET availability_status = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP 
          WHERE sku = ?
        `).bind(val, targetSku).run();

        // Cascade to all child variants
        await db.prepare(`
          UPDATE product_variants 
          SET is_available = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE parent_sku = ? OR variant_sku = ?
        `).bind(isAvail, targetSku, targetSku).run();

        await db.prepare("INSERT INTO sync_logs (source, action, target_sku, status, details_json) VALUES ('telegram', 'INLINE_AVAIL', ?, 'SUCCESS', ?)")
          .bind(targetSku, JSON.stringify({ status: val, user: senderId })).run();

        await answerCallbackQuery(botToken, cb.id, `Updated ${targetSku} to ${val}`);
        await sendTelegramMessage(botToken, chatId, `✅ *Product Availability Updated*\nSKU: \`${targetSku}\`\nNew Availability: *${val.toUpperCase()}* (Cascaded to all variants)`);
        return new Response('OK');
      }

      // B. TOGGLE PUBLICATION: "pub:SKU:status"
      if (actionType === 'pub') {
        const targetSku = parts[1];
        const val = parts[2];

        await db.prepare(`
          UPDATE products 
          SET publication_status = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP 
          WHERE sku = ?
        `).bind(val, targetSku).run();

        await answerCallbackQuery(botToken, cb.id, `Updated ${targetSku} to ${val}`);
        await sendTelegramMessage(botToken, chatId, `📢 *Storefront Status Updated*\nSKU: \`${targetSku}\`\nPublication: *${val.toUpperCase()}*`);
        return new Response('OK');
      }

      // C. PAGINATED CATEGORY LIST: "catlist:CATEGORY_SLUG_OR_BASE:PAGE"
      if (actionType === 'catlist') {
        const filterVal = parts[1];
        const page = parseInt(parts[2] || '0', 10);
        const pageSize = 8;
        const offset = page * pageSize;

        const totalRes = await db.prepare(`
          SELECT count(*) as total 
          FROM products 
          WHERE (base_construction = ? OR category_name = ? OR department = ?) AND publication_status = 'published'
        `).bind(filterVal, filterVal, filterVal).first<any>();
        const total = totalRes?.total || 0;

        const itemsRes = await db.prepare(`
          SELECT sku, name, price_inr, availability_status, inventory_status
          FROM products 
          WHERE (base_construction = ? OR category_name = ? OR department = ?) AND publication_status = 'published'
          ORDER BY id ASC
          LIMIT ? OFFSET ?
        `).bind(filterVal, filterVal, filterVal, pageSize, offset).all<any>();

        await answerCallbackQuery(botToken, cb.id);

        if (!itemsRes.results || itemsRes.results.length === 0) {
          await sendTelegramMessage(botToken, chatId, `🔍 No products found under *${filterVal}*.`);
          return new Response('OK');
        }

        const inline_keyboard: any[] = [];
        itemsRes.results.forEach((p: any) => {
          const availIcon = p.availability_status === 'available' ? '🟢' : '🔴';
          inline_keyboard.push([
            { text: `${availIcon} ${p.name.slice(0, 32)} (₹${p.price_inr})`, callback_data: `card:${p.sku}` }
          ]);
        });

        // Pagination row
        const navRow: any[] = [];
        if (page > 0) {
          navRow.push({ text: '⬅️ Prev', callback_data: `catlist:${filterVal}:${page - 1}` });
        }
        if (offset + pageSize < total) {
          navRow.push({ text: 'Next ➡️', callback_data: `catlist:${filterVal}:${page + 1}` });
        }
        if (navRow.length > 0) inline_keyboard.push(navRow);
        inline_keyboard.push([{ text: '📁 Back to Categories', callback_data: 'catmenu' }]);

        const listMsg = `📁 *${filterVal}* (Page ${page + 1} of ${Math.ceil(total / pageSize) || 1})\nTotal items: *${total}*\nTap any product below to manage:`;
        await sendTelegramMessage(botToken, chatId, listMsg, { inline_keyboard });
        return new Response('OK');
      }

      // D. PRODUCT OPERATIONAL CARD: "card:SKU"
      if (actionType === 'card') {
        const sku = parts[1];
        const p = await db.prepare(`
          SELECT id, sku, name, price_inr, sale_price_inr, category_name, base_construction,
                 publication_status, availability_status, inventory_status, version
          FROM products
          WHERE sku = ? LIMIT 1
        `).bind(sku).first<any>();

        if (!p) {
          await answerCallbackQuery(botToken, cb.id, 'Product not found');
          return new Response('OK');
        }

        const varCountRes = await db.prepare("SELECT count(*) as cnt FROM product_variants WHERE parent_sku = ?").bind(sku).first<any>();
        const varCount = varCountRes?.cnt || 0;

        await answerCallbackQuery(botToken, cb.id);

        const cardMsg = `📦 *${p.name}*\n` +
          `• SKU: \`${p.sku}\`\n` +
          `• Price: *₹${p.sale_price_inr || p.price_inr}* ${p.sale_price_inr ? `(Sale from ₹${p.price_inr})` : ''}\n` +
          `• Base: *${p.base_construction || 'Standard'}* | Cat: *${p.category_name}*\n` +
          `• Variations: *${varCount} variants*\n` +
          `• Status: *${p.publication_status.toUpperCase()}* | *${p.availability_status.toUpperCase()}* | *${p.inventory_status}*\n` +
          `• Version: \`v${p.version}\``;

        const inlineKeyboard = {
          inline_keyboard: [
            [
              { text: p.availability_status === 'available' ? '🔴 Make Unavailable' : '🟢 Make Available', callback_data: `avail:${p.sku}:${p.availability_status === 'available' ? 'unavailable' : 'available'}` },
              { text: p.publication_status === 'published' ? '⏸️ Pause' : '📢 Publish', callback_data: `pub:${p.sku}:${p.publication_status === 'published' ? 'draft' : 'published'}` }
            ],
            [
              { text: '📁 Back to Categories', callback_data: 'catmenu' }
            ]
          ]
        };

        await sendTelegramMessage(botToken, chatId, cardMsg, inlineKeyboard);
        return new Response('OK');
      }

      // E. BACK TO CATEGORY MENU: "catmenu"
      if (actionType === 'catmenu') {
        await answerCallbackQuery(botToken, cb.id);
        const baseCounts = await db.prepare(`
          SELECT base_construction, count(*) as cnt
          FROM products
          WHERE publication_status = 'published' AND base_construction IS NOT NULL
          GROUP BY base_construction
          ORDER BY cnt DESC
        `).all<any>();

        const inline_keyboard: any[] = [];
        const rows = baseCounts.results || [];
        for (let i = 0; i < rows.length; i += 2) {
          const r1 = rows[i];
          const rowBtns = [{ text: `${r1.base_construction} (${r1.cnt})`, callback_data: `catlist:${r1.base_construction}:0` }];
          if (rows[i + 1]) {
            const r2 = rows[i + 1];
            rowBtns.push({ text: `${r2.base_construction} (${r2.cnt})`, callback_data: `catlist:${r2.base_construction}:0` });
          }
          inline_keyboard.push(rowBtns);
        }

        await sendTelegramMessage(botToken, chatId, '📁 *Select a Category / Base Construction to browse:*', { inline_keyboard });
        return new Response('OK');
      }

      await answerCallbackQuery(botToken, cb.id);
      return new Response('OK');
    }

    // ------------------------------------------------------------------------
    // 3. MESSAGE & COMMAND HANDLERS
    // ------------------------------------------------------------------------
    const message = payload.message;
    if (!message) return new Response('OK', { status: 200 });

    const senderId = String(message.from?.id);
    const chatId = String(message.chat?.id);

    // Verify Sender authorization
    if (adminId && senderId !== adminId) {
      await sendTelegramMessage(botToken, chatId, `⛔ Access Denied. Your Telegram ID (${senderId}) is not authorized.`);
      return new Response('OK', { status: 200 });
    }

    const text: string = (message.text || '').trim();
    const caption: string = (message.caption || '').trim();

    // Photo Upload directly to Cloudflare R2
    if (message.photo && message.photo.length > 0 && (caption.startsWith('/newproduct') || caption.startsWith('/image'))) {
      if (!media) {
        await sendTelegramMessage(botToken, chatId, '❌ Cloudflare R2 Media Storage binding is not configured.');
        return new Response('OK');
      }

      const largestPhoto = message.photo[message.photo.length - 1];
      const fileId = largestPhoto.file_id;
      const fileInfoRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileInfo: any = await fileInfoRes.json();
      const filePath = fileInfo.result?.file_path;

      if (!filePath) {
        await sendTelegramMessage(botToken, chatId, '❌ Failed to retrieve image file from Telegram.');
        return new Response('OK');
      }

      const imgRes = await fetch(`https://api.telegram.org/file/bot${botToken}/${filePath}`);
      const imageKey = `products/tg-${Date.now()}.jpg`;
      const imgBuffer = await imgRes.arrayBuffer();

      await media.put(imageKey, imgBuffer, {
        httpMetadata: { contentType: 'image/jpeg' }
      });

      const publicImageUrl = `https://clickcareer.in/media/${imageKey}`;
      await sendTelegramMessage(botToken, chatId, `📸 *Image Uploaded to R2*\nURL:\n\`${publicImageUrl}\``);
      return new Response('OK');
    }

    // COMMAND: /start or /help
    if (text === '/start' || text === '/help') {
      const helpMsg = `👑 *SkyHair Commerce Control Centre*\n` +
        `Operational Control Panel\n\n` +
        `*System & Operational Health:*\n` +
        `• \`/status\` - Live system health, D1 connectivity & operational counters\n\n` +
        `*Browsing & Drill-downs:*\n` +
        `• \`/categories\` or \`/bases\` - Category drill-down with pagination & cards\n` +
        `• \`/products\` - Catalog snapshot by base construction\n` +
        `• \`/search <query>\` - Search products by name/SKU\n\n` +
        `*Live Controls (Cascades to all variants):*\n` +
        `• \`/available <sku>\` - Enable checkout\n` +
        `• \`/unavailable <sku>\` - Disable checkout (Enquiry only)\n` +
        `• \`/price <sku> <amount>\` - Update price across parent & variants\n` +
        `• \`/stock <sku> <qty>\` - Update inventory count\n` +
        `• \`/publish <sku>\` / \`/pause <sku>\` - Storefront visibility\n` +
        `• \`/lowstock\` / \`/outofstock\` - Inventory alerts\n` +
        `• \`/summary\` - Audit log history\n`;
      await sendTelegramMessage(botToken, chatId, helpMsg);
      return new Response('OK');
    }

    // COMMAND: /status (Operational Health & Infrastructure Check)
    if (text === '/status' || text.startsWith('/status ')) {
      let d1Status = 'Connected';
      let d1LatencyMs = 0;
      try {
        const start = Date.now();
        await db.prepare('SELECT 1 as ok').first();
        d1LatencyMs = Date.now() - start;
      } catch (d1Err: any) {
        d1Status = `Degraded: ${d1Err.message}`;
      }

      const r2Status = media ? 'Bound' : 'Not bound';

      let totalProducts = 0;
      let publishedProducts = 0;
      let availableProducts = 0;
      let totalVariants = 0;
      let pendingOrders = 0;
      let awaitingPaymentOrders = 0;

      try {
        const prodStats: any = await db.prepare(`
          SELECT 
            count(*) as total,
            sum(case when publication_status = 'published' then 1 else 0 end) as published,
            sum(case when availability_status = 'available' then 1 else 0 end) as available
          FROM products
        `).first();
        totalProducts = prodStats?.total || 0;
        publishedProducts = prodStats?.published || 0;
        availableProducts = prodStats?.available || 0;

        const varStats: any = await db.prepare('SELECT count(*) as total FROM product_variants').first();
        totalVariants = varStats?.total || 0;

        const orderStats: any = await db.prepare(`
          SELECT 
            sum(case when fulfillment_status = 'NEW' AND payment_status != 'CANCELLED' then 1 else 0 end) as pending_fulfillment,
            sum(case when payment_status = 'AWAITING_PAYMENT' then 1 else 0 end) as awaiting_payment
          FROM orders
        `).first();
        pendingOrders = orderStats?.pending_fulfillment || 0;
        awaitingPaymentOrders = orderStats?.awaiting_payment || 0;
      } catch (statsErr) {
        console.warn('Failed to query operational counters:', statsErr);
      }

      const statusMsg = `🟢 *SYSTEM HEALTH & OPERATIONAL STATUS*\n` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `• *Worker Status:* Healthy (Operational)\n` +
        `• *D1 Database:* ${d1Status} (${d1LatencyMs}ms)\n` +
        `• *R2 Media Storage:* ${r2Status}\n` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📊 *Catalog Metrics:*\n` +
        `• Total Products: *${totalProducts}*\n` +
        `• Total Variations: *${totalVariants}*\n` +
        `• Published on Storefront: *${publishedProducts}*\n` +
        `• Available for Purchase: *${availableProducts}*\n` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `📦 *Active Commerce:*\n` +
        `• Orders Pending Fulfillment: *${pendingOrders}*\n` +
        `• Orders Awaiting Payment: *${awaitingPaymentOrders}*\n` +
        `━━━━━━━━━━━━━━━━━━━━━━\n` +
        `⏱️ *System Time:* \`${new Date().toISOString()}\``;

      await sendTelegramMessage(botToken, chatId, statusMsg);
      return new Response(JSON.stringify({
        status: 'ok',
        worker: 'healthy',
        d1: d1Status,
        products: totalProducts,
        variants: totalVariants,
        pending_orders: pendingOrders
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // COMMAND: /categories or /bases (Interactive Category Drill-down Menu)
    if (text === '/categories' || text === '/bases') {
      const baseCounts = await db.prepare(`
        SELECT base_construction, count(*) as cnt
        FROM products
        WHERE publication_status = 'published' AND base_construction IS NOT NULL
        GROUP BY base_construction
        ORDER BY cnt DESC
      `).all<any>();

      const inline_keyboard: any[] = [];
      const rows = baseCounts.results || [];
      for (let i = 0; i < rows.length; i += 2) {
        const r1 = rows[i];
        const rowBtns = [{ text: `${r1.base_construction} (${r1.cnt})`, callback_data: `catlist:${r1.base_construction}:0` }];
        if (rows[i + 1]) {
          const r2 = rows[i + 1];
          rowBtns.push({ text: `${r2.base_construction} (${r2.cnt})`, callback_data: `catlist:${r2.base_construction}:0` });
        }
        inline_keyboard.push(rowBtns);
      }

      await sendTelegramMessage(botToken, chatId, '📁 *Select a Category / Base Construction to browse:*', { inline_keyboard });
      return new Response('OK');
    }

    // COMMAND: /products
    if (text === '/products') {
      const stats = await db.prepare(`
        SELECT 
          count(*) as total,
          sum(case when publication_status = 'published' then 1 else 0 end) as published,
          sum(case when availability_status = 'available' then 1 else 0 end) as available,
          sum(case when inventory_status = 'in_stock' then 1 else 0 end) as in_stock
        FROM products
      `).first<any>();

      const varCount = await db.prepare("SELECT count(*) as total FROM product_variants").first<any>();

      const baseCounts = await db.prepare(`
        SELECT base_construction, count(*) as cnt
        FROM products
        WHERE publication_status = 'published' AND base_construction IS NOT NULL
        GROUP BY base_construction
        ORDER BY cnt DESC
      `).all<any>();

      let baseSummary = "";
      if (baseCounts.results && baseCounts.results.length > 0) {
        baseSummary = `\n🏗️ *By Base Construction:*\n` +
          baseCounts.results.map((b: any) => `• ${b.base_construction}: *${b.cnt}*`).join('\n') + `\n`;
      }

      const msg = `📊 *Product Catalog Snapshot*\n\n` +
        `• *Total Products:* ${stats?.total || 0}\n` +
        `• *Total Variations:* ${varCount?.total || 0}\n` +
        `• *Published on Site:* ${stats?.published || 0}\n` +
        `• *Purchasable (Available):* ${stats?.available || 0}\n` +
        `• *In-Stock Items:* ${stats?.in_stock || 0}\n` +
        baseSummary +
        `\n_Send /categories to drill down and manage systems._`;

      const inlineKeyboard = {
        inline_keyboard: [
          [{ text: '📁 Browse by Categories', callback_data: 'catmenu' }]
        ]
      };

      await sendTelegramMessage(botToken, chatId, msg, inlineKeyboard);
      return new Response('OK');
    }

    // COMMAND: /search <query>
    if (text.startsWith('/search')) {
      const q = text.replace('/search', '').trim();
      if (!q) {
        await sendTelegramMessage(botToken, chatId, '⚠️ Please provide a SKU or search term. Example: `/search Lace`');
        return new Response('OK');
      }

      const rows = await db.prepare(`
        SELECT id, sku, name, price_inr, sale_price_inr, publication_status, availability_status, inventory_status
        FROM products
        WHERE sku LIKE ? OR name LIKE ?
        LIMIT 5
      `).bind(`%${q}%`, `%${q}%`).all<any>();

      if (!rows.results || rows.results.length === 0) {
        await sendTelegramMessage(botToken, chatId, `🔍 No products matched "${q}".`);
        return new Response('OK');
      }

      for (const p of rows.results) {
        const pMsg = `📦 *${p.name}*\n` +
          `• SKU: \`${p.sku}\`\n` +
          `• Price: ₹${p.sale_price_inr || p.price_inr}\n` +
          `• Status: *${p.publication_status}* | *${p.availability_status}* | *${p.inventory_status}*`;

        const inlineKeyboard = {
          inline_keyboard: [
            [
              { text: '🟢 Available', callback_data: `avail:${p.sku}:available` },
              { text: '🔴 Unavailable', callback_data: `avail:${p.sku}:unavailable` }
            ],
            [
              { text: '📢 Publish', callback_data: `pub:${p.sku}:published` },
              { text: '⏸️ Pause', callback_data: `pub:${p.sku}:draft` }
            ]
          ]
        };
        await sendTelegramMessage(botToken, chatId, pMsg, inlineKeyboard);
      }
      return new Response('OK');
    }

    // COMMAND: /available <sku> (Cascades to all variants)
    if (text.startsWith('/available')) {
      const sku = text.replace('/available', '').trim();
      if (!sku) {
        await sendTelegramMessage(botToken, chatId, '⚠️ Usage: `/available <sku>`');
        return new Response('OK');
      }

      await db.prepare("UPDATE products SET availability_status = 'available', version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?").bind(sku).run();
      await db.prepare("UPDATE product_variants SET is_available = 1, updated_at = CURRENT_TIMESTAMP WHERE variant_sku = ? OR parent_sku = ?").bind(sku, sku).run();
      await db.prepare("INSERT INTO sync_logs (source, action, target_sku, status, details_json) VALUES ('telegram', 'SET_AVAILABLE', ?, 'SUCCESS', '{}')").bind(sku).run();

      await sendTelegramMessage(botToken, chatId, `✅ *Product Availability Restored*\nSKU: \`${sku}\` is now available for customer orders on the website (cascaded to all variants).`);
      return new Response('OK');
    }

    // COMMAND: /unavailable <sku> (Cascades to all variants)
    if (text.startsWith('/unavailable')) {
      const sku = text.replace('/unavailable', '').trim();
      if (!sku) {
        await sendTelegramMessage(botToken, chatId, '⚠️ Usage: `/unavailable <sku>`');
        return new Response('OK');
      }

      await db.prepare("UPDATE products SET availability_status = 'unavailable', version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?").bind(sku).run();
      await db.prepare("UPDATE product_variants SET is_available = 0, updated_at = CURRENT_TIMESTAMP WHERE variant_sku = ? OR parent_sku = ?").bind(sku, sku).run();
      await db.prepare("INSERT INTO sync_logs (source, action, target_sku, status, details_json) VALUES ('telegram', 'SET_UNAVAILABLE', ?, 'SUCCESS', '{}')").bind(sku).run();

      await sendTelegramMessage(botToken, chatId, `⏸️ *Product Marked Unavailable*\nSKU: \`${sku}\` is marked as unavailable/enquiry-only (cascaded to all variants).`);
      return new Response('OK');
    }

    // COMMAND: /price <sku> <inr> (Cascades to child variants)
    if (text.startsWith('/price')) {
      const parts = text.split(/\s+/);
      const sku = parts[1];
      const price = parseInt(parts[2], 10);

      if (!sku || isNaN(price)) {
        await sendTelegramMessage(botToken, chatId, '⚠️ Usage: `/price <sku> <amount>`\nExample: `/price SH001 24999`');
        return new Response('OK');
      }

      // 1. Update parent product
      await db.prepare("UPDATE products SET price_inr = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?").bind(price, sku).run();
      
      // 2. Cascade update to all variants of this product
      await db.prepare("UPDATE product_variants SET price_inr = ?, updated_at = CURRENT_TIMESTAMP WHERE parent_sku = ? OR variant_sku = ?").bind(price, sku, sku).run();

      await db.prepare("INSERT INTO sync_logs (source, action, target_sku, status, details_json) VALUES ('telegram', 'UPDATE_PRICE', ?, 'SUCCESS', ?)")
        .bind(sku, JSON.stringify({ price })).run();

      await sendTelegramMessage(botToken, chatId, `💰 *Selling Price Updated*\nSKU: \`${sku}\`\nNew Price: *₹${price.toLocaleString('en-IN')}* (Cascaded to child variants)`);
      return new Response('OK');
    }

    // COMMAND: /stock <sku> <qty> (Updates inventory & parent status)
    if (text.startsWith('/stock')) {
      const parts = text.split(/\s+/);
      const sku = parts[1];
      const qty = parseInt(parts[2], 10);

      if (!sku || isNaN(qty)) {
        await sendTelegramMessage(botToken, chatId, '⚠️ Usage: `/stock <sku> <quantity>`\nExample: `/stock SH001 15`');
        return new Response('OK');
      }

      const invStatus = qty > 0 ? 'in_stock' : 'out_of_stock';
      await db.prepare("UPDATE products SET inventory_status = ?, in_stock = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?")
        .bind(invStatus, qty > 0 ? 1 : 0, sku).run();
      
      await db.prepare("UPDATE product_variants SET stock_quantity = ?, is_available = ?, updated_at = CURRENT_TIMESTAMP WHERE variant_sku = ? OR parent_sku = ?")
        .bind(qty, qty > 0 ? 1 : 0, sku, sku).run();

      await db.prepare(`
        INSERT INTO inventory (sku, stock_quantity, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(sku) DO UPDATE SET stock_quantity = excluded.stock_quantity, updated_at = CURRENT_TIMESTAMP
      `).bind(sku, qty).run();

      await sendTelegramMessage(botToken, chatId, `📦 *Stock Updated*\nSKU: \`${sku}\`\nNew Quantity: *${qty}* (${invStatus})`);
      return new Response('OK');
    }

    // COMMAND: /publish <sku>
    if (text.startsWith('/publish')) {
      const sku = text.replace('/publish', '').trim();
      await db.prepare("UPDATE products SET publication_status = 'published', version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?").bind(sku).run();
      await sendTelegramMessage(botToken, chatId, `🚀 *Product Published*\nSKU: \`${sku}\` is now live on the storefront.`);
      return new Response('OK');
    }

    // COMMAND: /pause <sku>
    if (text.startsWith('/pause')) {
      const sku = text.replace('/pause', '').trim();
      await db.prepare("UPDATE products SET publication_status = 'draft', version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE sku = ?").bind(sku).run();
      await sendTelegramMessage(botToken, chatId, `⏸️ *Product Paused*\nSKU: \`${sku}\` has been unpublished and hidden from public catalog.`);
      return new Response('OK');
    }

    // COMMAND: /lowstock
    if (text === '/lowstock') {
      const low = await db.prepare(`
        SELECT sku, stock_quantity, low_stock_threshold
        FROM inventory
        WHERE stock_quantity <= low_stock_threshold AND stock_quantity > 0
        LIMIT 10
      `).all<any>();

      if (!low.results || low.results.length === 0) {
        await sendTelegramMessage(botToken, chatId, '✅ No low stock warnings. All active SKUs are sufficiently stocked.');
        return new Response('OK');
      }

      let msg = `⚠️ *Low Stock Alerts:*\n`;
      low.results.forEach((r: any) => {
        msg += `• SKU: \`${r.sku}\` — Only *${r.stock_quantity}* units left!\n`;
      });
      await sendTelegramMessage(botToken, chatId, msg);
      return new Response('OK');
    }

    // COMMAND: /outofstock
    if (text === '/outofstock') {
      const out = await db.prepare(`
        SELECT sku, name FROM products WHERE inventory_status = 'out_of_stock' OR in_stock = 0 LIMIT 10
      `).all<any>();

      if (!out.results || out.results.length === 0) {
        await sendTelegramMessage(botToken, chatId, '✅ Zero products are currently out of stock.');
        return new Response('OK');
      }

      let msg = `🔴 *Out-of-Stock Products:*\n`;
      out.results.forEach((r: any) => {
        msg += `• \`${r.sku}\` - ${r.name}\n`;
      });
      await sendTelegramMessage(botToken, chatId, msg);
      return new Response('OK');
    }

    // COMMAND: /summary
    if (text === '/summary') {
      const recentSync = await db.prepare("SELECT action, target_sku, status, created_at FROM sync_logs ORDER BY id DESC LIMIT 5").all<any>();
      let msg = `📋 *Commerce Control Centre Summary*\n\n*Recent Synchronisations:*\n`;
      if (recentSync.results && recentSync.results.length > 0) {
        recentSync.results.forEach((s: any) => {
          msg += `• [${s.status}] ${s.action} on \`${s.target_sku || 'ALL'}\` (${s.created_at})\n`;
        });
      } else {
        msg += `No recent sync operations recorded.\n`;
      }
      await sendTelegramMessage(botToken, chatId, msg);
      return new Response('OK');
    }

    return new Response('OK', { status: 200 });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
