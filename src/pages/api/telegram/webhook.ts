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

async function sendTelegramMessage(token: string, chatId: string, text: string) {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = (locals as any).runtime?.env as Env || {};
    const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token');

    // 1. Secret header verification if configured
    if (runtimeEnv.TELEGRAM_WEBHOOK_SECRET && secret !== runtimeEnv.TELEGRAM_WEBHOOK_SECRET) {
      return new Response('Unauthorized', { status: 401 });
    }

    const payload = await request.json();
    const message = payload.message;
    if (!message) return new Response('OK', { status: 200 });

    const senderId = String(message.from?.id);
    const adminId = runtimeEnv.ADMIN_TELEGRAM_ID || '123456789';

    // 2. Restrict commands strictly to store admin
    if (adminId && senderId !== adminId) {
      return new Response('Forbidden', { status: 403 });
    }

    const botToken = runtimeEnv.TELEGRAM_BOT_TOKEN || '';
    const chatId = String(message.chat.id);
    const db = runtimeEnv.DB;
    const media = runtimeEnv.MEDIA;

    const text: string = message.text || '';
    const caption: string = message.caption || '';

    // Handle Photo + Caption upload directly to R2 and D1
    if (message.photo && message.photo.length > 0 && caption.startsWith('/newproduct')) {
      if (!media || !db) {
        await sendTelegramMessage(botToken, chatId, '❌ Database or Media Storage binding not connected.');
        return new Response('OK');
      }

      const largestPhoto = message.photo[message.photo.length - 1];
      const fileId = largestPhoto.file_id;

      // Get file path from Telegram
      const fileInfoRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileInfo = await fileInfoRes.json();
      const filePath = fileInfo.result?.file_path;

      if (!filePath) {
        await sendTelegramMessage(botToken, chatId, '❌ Failed to fetch file path from Telegram.');
        return new Response('OK');
      }

      // Stream image from Telegram directly into Cloudflare R2
      const imgRes = await fetch(`https://api.telegram.org/file/bot${botToken}/${filePath}`);
      const imageKey = `products/tg-${Date.now()}.jpg`;
      
      const imgBuffer = await imgRes.arrayBuffer();
      await media.put(imageKey, imgBuffer, {
        httpMetadata: { contentType: 'image/jpeg' }
      });

      // Parse caption: /newproduct <name> | <category> | <base_type> | <price>
      const parts = caption.replace('/newproduct', '').split('|').map(s => s.trim());
      const prodName = parts[0] || 'Custom Hair System';
      const category = parts[1] || 'Hair Systems';
      const baseType = parts[2] || 'Lace';
      const price = parseInt(parts[3] || '9999', 10);
      const slug = `p-${Date.now()}`;
      const imgUrl = `/images/${imageKey}`;

      await db.prepare(`
        INSERT INTO products (slug, name, category, base_type, price_inr, images_json, in_stock)
        VALUES (?, ?, ?, ?, ?, ?, 1)
      `).bind(slug, prodName, category, baseType, price, JSON.stringify([imgUrl])).run();

      await sendTelegramMessage(botToken, chatId, `✅ *Product Created!*\nName: ${prodName}\nPrice: ₹${price}\nSlug: \`${slug}\``);
      return new Response('OK');
    }

    // Command: /stock <id> <on|off>
    if (text.startsWith('/stock')) {
      const [, prodIdStr, flag] = text.split(' ');
      const prodId = parseInt(prodIdStr, 10);
      const inStock = flag?.toLowerCase() === 'on' ? 1 : 0;

      if (db && prodId) {
        await db.prepare('UPDATE products SET in_stock = ? WHERE id = ?').bind(inStock, prodId).run();
        await sendTelegramMessage(botToken, chatId, `✅ Stock for product *#${prodId}* set to *${flag?.toUpperCase()}*`);
      } else {
        await sendTelegramMessage(botToken, chatId, '❌ Usage: `/stock <product_id> <on|off>`');
      }
      return new Response('OK');
    }

    // Command: /price <id> <amount>
    if (text.startsWith('/price')) {
      const [, prodIdStr, priceStr] = text.split(' ');
      const prodId = parseInt(prodIdStr, 10);
      const newPrice = parseInt(priceStr, 10);

      if (db && prodId && newPrice) {
        await db.prepare('UPDATE products SET price_inr = ? WHERE id = ?').bind(newPrice, prodId).run();
        await sendTelegramMessage(botToken, chatId, `✅ Price for product *#${prodId}* updated to *₹${newPrice.toLocaleString('en-IN')}*`);
      } else {
        await sendTelegramMessage(botToken, chatId, '❌ Usage: `/price <product_id> <new_price_inr>`');
      }
      return new Response('OK');
    }

    // Command: /paid <order_number>
    if (text.startsWith('/paid')) {
      const [, orderNumber] = text.split(' ');
      if (db && orderNumber) {
        await db.prepare("UPDATE orders SET payment_status = 'PAID', fulfillment_status = 'CONFIRMED' WHERE order_number = ?").bind(orderNumber).run();
        await sendTelegramMessage(botToken, chatId, `🎉 Order *${orderNumber}* marked as *PAID* and *CONFIRMED*!`);
      } else {
        await sendTelegramMessage(botToken, chatId, '❌ Usage: `/paid <order_number>`');
      }
      return new Response('OK');
    }

    // Command: /ship <order_number> <courier> <awb>
    if (text.startsWith('/ship')) {
      const [, orderNumber, courier, awb] = text.split(' ');
      if (db && orderNumber && courier && awb) {
        await db.prepare("UPDATE orders SET fulfillment_status = 'SHIPPED', courier_name = ?, awb_number = ? WHERE order_number = ?").bind(courier, awb, orderNumber).run();
        await sendTelegramMessage(botToken, chatId, `🚚 Order *${orderNumber}* marked as *SHIPPED* via *${courier}* (AWB: \`${awb}\`)`);
      } else {
        await sendTelegramMessage(botToken, chatId, '❌ Usage: `/ship <order_number> <courier_name> <awb_number>`');
      }
      return new Response('OK');
    }

    // Help command fallback
    if (text.startsWith('/help') || text.startsWith('/start')) {
      const helpMsg = `👑 *Shamim Hair Wig Admin Bot*\n\n` +
        `• \`/stock <id> <on|off>\` - Toggle product in-stock\n` +
        `• \`/price <id> <amount>\` - Update product price\n` +
        `• \`/paid <order_number>\` - Mark order as paid & confirmed\n` +
        `• \`/ship <order_number> <courier> <awb>\` - Dispatch order with tracking\n` +
        `• *Upload photo with caption:* \`/newproduct Name | Category | BaseType | Price\``;
      await sendTelegramMessage(botToken, chatId, helpMsg);
    }

    return new Response('OK', { status: 200 });
  } catch (err: any) {
    return new Response(`Error: ${err.message}`, { status: 500 });
  }
};
