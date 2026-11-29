import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../lib/customer-auth';

interface Env {
  DB?: D1Database;
  TELEGRAM_BOT_TOKEN?: string;
  ADMIN_TELEGRAM_ID?: string;
  WHATSAPP_NUMBER?: string;
}

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ success: false, error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const {
      customer_name,
      phone,
      email,
      shipping_address,
      items,
      coupon_code,
      validate_only
    } = body;

    // 1. Mandatory input schema validations
    if (!customer_name || typeof customer_name !== 'string' || customer_name.trim().length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'Customer name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!phone || typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10) {
      return new Response(JSON.stringify({ success: false, error: 'A valid 10-digit phone number is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'Cart is empty. At least one item is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Flexible address handling: if user submitted partial address or wants WhatsApp confirmation
    const finalAddress = (shipping_address && typeof shipping_address === 'object' && shipping_address.address && String(shipping_address.address).trim().length > 0)
      ? {
          address: String(shipping_address.address).trim(),
          city: String(shipping_address.city || 'India').trim(),
          state: String(shipping_address.state || 'India').trim(),
          pincode: String(shipping_address.pincode || '').trim()
        }
      : {
          address: 'Delivery address to be confirmed via WhatsApp',
          city: (shipping_address && shipping_address.city) ? String(shipping_address.city).trim() : 'India',
          state: (shipping_address && shipping_address.state) ? String(shipping_address.state).trim() : 'India',
          pincode: (shipping_address && shipping_address.pincode) ? String(shipping_address.pincode).trim() : ''
        };

    const hasCompleteAddress = Boolean(finalAddress.address !== 'Delivery address to be confirmed via WhatsApp' && finalAddress.city && finalAddress.pincode);
    const addressStatus = hasCompleteAddress ? 'CONFIRMED' : 'PENDING_CONFIRMATION';

    const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as Env;
    const db = runtimeEnv.DB;

    if (!db) {
      return new Response(JSON.stringify({ success: false, error: 'Database service is currently unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 2. Authoritative Price Recalculation & Stock/Variant Verification strictly from D1
    let subtotal = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const productId = Number(item.id || item.product_id);
      if (!productId || isNaN(productId)) {
        return new Response(JSON.stringify({ success: false, error: `Invalid product ID: ${item.id}` }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Query D1 directly for product
      const dbProd: any = await db.prepare(`
        SELECT id, sku, name, price_inr, sale_price_inr, publication_status, availability_status, inventory_status, in_stock
        FROM products
        WHERE id = ?
      `).bind(productId).first();

      if (!dbProd) {
        return new Response(JSON.stringify({
          success: false,
          error: `Product with ID ${productId} does not exist in the database`
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Check product publication lifecycle status
      if (dbProd.publication_status !== 'published') {
        return new Response(JSON.stringify({
          success: false,
          error: `Product "${dbProd.name}" is not published for sale`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Check product availability and stock
      if (dbProd.availability_status !== 'available' || dbProd.in_stock === 0 || dbProd.inventory_status === 'out_of_stock') {
        return new Response(JSON.stringify({
          success: false,
          error: `Product "${dbProd.name}" is currently unavailable or out of stock`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Validate Quantity
      const qty = parseInt(String(item.quantity), 10);
      if (isNaN(qty) || qty < 1 || qty > 50) {
        return new Response(JSON.stringify({
          success: false,
          error: `Invalid quantity for product "${dbProd.name}". Must be between 1 and 50.`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Determine authoritative price and check variant if applicable
      let unitPrice: number;
      let selectedVariantTitle = '';
      let variantSku = '';

      const variantId = item.variant_id ? Number(item.variant_id) : null;
      const requestedVariantSku = item.variant_sku ? String(item.variant_sku) : null;

      if (variantId || requestedVariantSku) {
        let variantRow: any = null;
        if (variantId) {
          variantRow = await db.prepare(`
            SELECT id, parent_id, variant_sku, title, price_inr, sale_price_inr, stock_quantity, is_available
            FROM product_variants
            WHERE id = ? AND parent_id = ?
          `).bind(variantId, productId).first();
        } else if (requestedVariantSku) {
          variantRow = await db.prepare(`
            SELECT id, parent_id, variant_sku, title, price_inr, sale_price_inr, stock_quantity, is_available
            FROM product_variants
            WHERE variant_sku = ? AND parent_id = ?
          `).bind(requestedVariantSku, productId).first();
        }

        if (!variantRow) {
          return new Response(JSON.stringify({
            success: false,
            error: `Selected variant does not exist for product "${dbProd.name}"`
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        if (variantRow.is_available === 0 || variantRow.stock_quantity <= 0) {
          return new Response(JSON.stringify({
            success: false,
            error: `Selected variant "${variantRow.title}" is out of stock`
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        if (qty > variantRow.stock_quantity) {
          return new Response(JSON.stringify({
            success: false,
            error: `Requested quantity (${qty}) exceeds available stock (${variantRow.stock_quantity}) for "${variantRow.title}"`
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        // Authoritative D1 variant price (never trust item.price)
        unitPrice = (variantRow.sale_price_inr && variantRow.sale_price_inr < variantRow.price_inr)
          ? variantRow.sale_price_inr
          : variantRow.price_inr;
        selectedVariantTitle = variantRow.title;
        variantSku = variantRow.variant_sku;
      } else {
        // Authoritative D1 base product price (never trust item.price)
        unitPrice = (dbProd.sale_price_inr && dbProd.sale_price_inr < dbProd.price_inr)
          ? dbProd.sale_price_inr
          : dbProd.price_inr;
      }

      subtotal += unitPrice * qty;

      validatedItems.push({
        id: productId,
        sku: variantSku || dbProd.sku,
        name: dbProd.name,
        variant_title: selectedVariantTitle || undefined,
        price: unitPrice,
        quantity: qty,
        attributes: item.attributes || {}
      });
    }

    // 3. Server-side Coupon Verification against D1
    let discount = 0;
    if (coupon_code && typeof coupon_code === 'string' && coupon_code.trim()) {
      const cleanCoupon = coupon_code.trim().toUpperCase();
      let matchedCoupon: any = null;

      try {
        matchedCoupon = await db.prepare(`
          SELECT code, discount_type, discount_value, min_cart_inr, is_active
          FROM coupons
          WHERE UPPER(code) = ? AND is_active = 1
        `).bind(cleanCoupon).first();
      } catch (couponErr) {
        console.warn('Coupon table lookup error:', couponErr);
      }

      if (matchedCoupon) {
        if (subtotal < (matchedCoupon.min_cart_inr || 0)) {
          return new Response(JSON.stringify({
            success: false,
            error: `Coupon "${cleanCoupon}" requires a minimum cart value of ₹${matchedCoupon.min_cart_inr}`
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        if (matchedCoupon.discount_type === 'PERCENT') {
          discount = Math.round(subtotal * (Number(matchedCoupon.discount_value) / 100));
        } else if (matchedCoupon.discount_type === 'FLAT') {
          discount = Math.min(Number(matchedCoupon.discount_value), subtotal);
        }
      } else if (cleanCoupon === 'SHAMIM10' && subtotal >= 1999) {
        discount = Math.round(subtotal * 0.10);
      } else if (cleanCoupon === 'FLAT500' && subtotal >= 4999) {
        discount = 500;
      } else {
        return new Response(JSON.stringify({
          success: false,
          error: `Coupon "${cleanCoupon}" is invalid or expired`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    const total = Math.max(0, subtotal - discount);

    // If request was for validation/dry-run only, return verified calculation without creating an order
    if (validate_only === true) {
      return new Response(JSON.stringify({
        success: true,
        valid: true,
        subtotal_inr: subtotal,
        discount_inr: discount,
        total_inr: total,
        items: validatedItems
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 4. Resolve customer session if logged in
    const session = await getCustomerSession(request, db);
    const customerId = session?.customer?.id || null;

    // 5. Generate unique order number & invoice token
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `SHW-2026-${randomSuffix}`;
    const invoiceToken = crypto.randomUUID();

    // 6. Save Order to Cloudflare D1 (Strict, Fail-Closed)
    const insertRes = await db.prepare(`
      INSERT INTO orders (
        order_number, customer_id, customer_name, phone, email, shipping_address_json,
        items_json, subtotal_inr, discount_inr, total_inr, coupon_code,
        payment_method, payment_status, fulfillment_status, address_status, invoice_token
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL_UPI', 'AWAITING_PAYMENT', 'NEW', ?, ?)
    `).bind(
      orderNumber,
      customerId,
      customer_name.trim(),
      phone.replace(/\D/g, '').slice(-10),
      email?.trim() || (session?.customer?.email || null),
      JSON.stringify(finalAddress),
      JSON.stringify(validatedItems),
      subtotal,
      discount,
      total,
      coupon_code?.trim() || null,
      addressStatus,
      invoiceToken
    ).run();

    if (!insertRes.success) {
      throw new Error('Database failed to record order');
    }

    // Optional: save address to customer account if requested
    if (session && body.save_address_to_account && hasCompleteAddress) {
      try {
        await db.prepare(`
          INSERT INTO customer_addresses (
            customer_id, recipient_name, phone, address_line1, city, state, pincode, is_default
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)
        `).bind(
          session.customer.id,
          customer_name.trim(),
          phone.replace(/\D/g, '').slice(-10),
          finalAddress.address,
          finalAddress.city,
          finalAddress.state,
          finalAddress.pincode
        ).run();
      } catch (addrErr) {
        console.warn('Optional address save warning:', addrErr);
      }
    }

    // 6. Send Telegram notification if configured
    const botToken = runtimeEnv.TELEGRAM_BOT_TOKEN;
    const adminChatId = runtimeEnv.ADMIN_TELEGRAM_ID;

    if (botToken && adminChatId) {
      const formattedItems = validatedItems.map(i => {
        const attrStr = i.attributes && Object.keys(i.attributes).length > 0
          ? ` [${Object.entries(i.attributes).map(([k, v]) => `${k}:${v}`).join(', ')}]`
          : '';
        return `• ${i.name} x${i.quantity} (₹${i.price.toLocaleString('en-IN')})${attrStr}`;
      }).join('\n');

      const telegramMsg = `🛎 *NEW ORDER RECEIVED!*\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `*Order #:* \`${orderNumber}\`\n` +
        `*Customer:* ${customer_name.trim()}\n` +
        `*Phone:* +91${phone.replace(/\D/g, '').slice(-10)}\n` +
        `*Address:* ${shipping_address.address}, ${shipping_address.city} - ${shipping_address.pincode}\n` +
        `\n*Items Ordered:*\n${formattedItems}\n\n` +
        `*Subtotal:* ₹${subtotal.toLocaleString('en-IN')}\n` +
        (discount > 0 ? `*Discount:* -₹${discount.toLocaleString('en-IN')} (${coupon_code})\n` : '') +
        `*Total Payable:* ₹${total.toLocaleString('en-IN')}\n` +
        `*Payment Method:* MANUAL_UPI\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `👉 [Click to WhatsApp Customer](https://wa.me/91${phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${customer_name.trim()}, Shamim Hair Wig Expert here regarding your Order ${orderNumber} for ₹${total.toLocaleString('en-IN')}. Here is our UPI ID / QR code for confirmation.`)})`;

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
      subtotal_inr: subtotal,
      discount_inr: discount,
      total_inr: total
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message || 'Server error processing checkout' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
