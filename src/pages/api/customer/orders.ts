import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../lib/customer-auth';

export const prerender = false;

// GET /api/customer/orders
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
        id,
        order_number,
        customer_name,
        phone,
        email,
        shipping_address_json,
        items_json,
        subtotal_inr,
        discount_inr,
        total_inr,
        coupon_code,
        payment_method,
        payment_status,
        fulfillment_status,
        address_status,
        invoice_token,
        created_at
      FROM orders
      WHERE customer_id = ?
      ORDER BY id DESC
    `).bind(session.customer.id).all();

    const formatted = (results || []).map((row: any) => {
      let items = [];
      let shippingAddress = {};
      try {
        items = typeof row.items_json === 'string' ? JSON.parse(row.items_json) : (row.items_json || []);
      } catch {
        items = [];
      }
      try {
        shippingAddress = typeof row.shipping_address_json === 'string' ? JSON.parse(row.shipping_address_json) : (row.shipping_address_json || {});
      } catch {
        shippingAddress = {};
      }

      return {
        id: row.id,
        order_number: row.order_number,
        customer_name: row.customer_name,
        phone: row.phone,
        email: row.email,
        shipping_address: shippingAddress,
        items,
        subtotal_inr: row.subtotal_inr,
        discount_inr: row.discount_inr,
        total_inr: row.total_inr,
        coupon_code: row.coupon_code,
        payment_method: row.payment_method,
        payment_status: row.payment_status,
        fulfillment_status: row.fulfillment_status,
        address_status: row.address_status || 'PENDING_CONFIRMATION',
        invoice_url: `/invoice/${row.order_number}?token=${row.invoice_token}`,
        created_at: row.created_at
      };
    });

    return new Response(JSON.stringify({
      success: true,
      orders: formatted
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Fetch customer orders error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to fetch customer orders' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
