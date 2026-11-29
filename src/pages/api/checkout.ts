import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getProductById } from '../../lib/db';

interface Env {
  DB?: D1Database;
  TELEGRAM_BOT_TOKEN?: string;
  ADMIN_TELEGRAM_ID?: string;
  WHATSAPP_NUMBER?: string;
}

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = await request.json();
    const {
      customer_name,
      phone,
      email,
      shipping_address,
      items,
      coupon_code
    } = body;

    // Validation
    if (!customer_name || !phone || !items || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'Missing required customer or items details' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const runtimeEnv = (locals as any).runtime?.env as Env || {};
    const db = runtimeEnv.DB;

    // 1. Calculate & validate pricing server-side against catalog / D1
    let subtotal = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const dbProd = await getProductById(Number(item.id), db);
      const unitPrice = dbProd ? (dbProd.sale_price_inr && dbProd.sale_price_inr < dbProd.price_inr ? dbProd.sale_price_inr : dbProd.price_inr) : Number(item.price);
      const qty = Math.max(1, Number(item.quantity) || 1);
      subtotal += unitPrice * qty;

      validatedItems.push({
        id: item.id,
        name: dbProd?.name || item.name,
        price: unitPrice,
        quantity: qty,
        attributes: item.attributes || {}
      });
    }

    // 2. Validate coupon
    let discount = 0;
    if (coupon_code) {
      const code = String(coupon_code).toUpperCase();
      if (code === 'SHAMIM10' && subtotal >= 1999) {
        discount = Math.round(subtotal * 0.10);
      } else if (code === 'FLAT500' && subtotal >= 4999) {
        discount = 500;
      }
    }

    const total = Math.max(0, subtotal - discount);

    // 3. Generate unique order number (SHW-2026-XXXX) & invoice token
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `SHW-2026-${randomSuffix}`;
    const invoiceToken = crypto.randomUUID();

    // 4. Save to Cloudflare D1
    if (db) {
      try {
        await db.prepare(`
          INSERT INTO orders (
            order_number, customer_name, phone, email, shipping_address_json,
            items_json, subtotal_inr, discount_inr, total_inr, coupon_code,
            payment_method, payment_status, fulfillment_status, invoice_token
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL_UPI', 'AWAITING_PAYMENT', 'NEW', ?)
        `).bind(
          orderNumber,
          customer_name,
          phone,
          email || null,
          JSON.stringify(shipping_address),
          JSON.stringify(validatedItems),
          subtotal,
          discount,
          total,
          coupon_code || null,
          invoiceToken
        ).run();
      } catch (dbErr) {
        console.error('Failed to insert order into D1:', dbErr);
      }
    }

    // 5. Send Telegram Notification to Store Admin
    const botToken = runtimeEnv.TELEGRAM_BOT_TOKEN;
    const adminChatId = runtimeEnv.ADMIN_TELEGRAM_ID;

    if (botToken && adminChatId) {
      const formattedItems = validatedItems.map(i => {
        const attrStr = Object.entries(i.attributes).map(([k, v]) => `${k}:${v}`).join(', ');
        return `• ${i.name} x${i.quantity} (₹${i.price}) ${attrStr ? `[${attrStr}]` : ''}`;
      }).join('\n');

      const telegramMsg = `🛎 *NEW ORDER RECEIVED!*\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `*Order #:* \`${orderNumber}\`\n` +
        `*Customer:* ${customer_name}\n` +
        `*Phone:* +91${phone}\n` +
        `*Address:* ${shipping_address.address}, ${shipping_address.city} - ${shipping_address.pincode}\n` +
        `\n*Items Ordered:*\n${formattedItems}\n\n` +
        `*Subtotal:* ₹${subtotal.toLocaleString('en-IN')}\n` +
        (discount > 0 ? `*Discount:* -₹${discount.toLocaleString('en-IN')} (${coupon_code})\n` : '') +
        `*Total Payable:* ₹${total.toLocaleString('en-IN')}\n` +
        `*Payment Method:* MANUAL_UPI\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `👉 [Click to WhatsApp Customer](https://wa.me/91${phone}?text=${encodeURIComponent(`Hi ${customer_name}, Shamim Hair Wig Expert here regarding your Order ${orderNumber} for ₹${total.toLocaleString('en-IN')}. Here is our UPI ID / QR code for confirmation.`)})`;

      try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: adminChatId,
            text: telegramMsg,
            parse_mode: 'Markdown',
            disable_web_page_preview: true
          })
        });
      } catch (tErr) {
        console.error('Telegram notification error:', tErr);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      order_number: orderNumber,
      invoice_token: invoiceToken,
      total_inr: total
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message || 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
