import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession, timingSafeEqual } from '../../../../lib/customer-auth';

export const prerender = false;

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

  const { order_number, invoice_token } = body;

  if (!order_number || typeof order_number !== 'string' || !order_number.trim()) {
    return new Response(JSON.stringify({ success: false, error: 'Order reference number is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!invoice_token || typeof invoice_token !== 'string' || !invoice_token.trim()) {
    return new Response(JSON.stringify({ success: false, error: 'Invoice security token is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const order: any = await db.prepare(`
      SELECT id, order_number, customer_id, invoice_token
      FROM orders
      WHERE UPPER(order_number) = ?
    `).bind(order_number.trim().toUpperCase()).first();

    if (!order) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Order not found. Please verify the order reference number.'
      }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!order.invoice_token || !timingSafeEqual(order.invoice_token.trim(), invoice_token.trim())) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Security token mismatch. Please provide the exact invoice token found on your order confirmation page.'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (order.customer_id && order.customer_id !== session.customer.id) {
      return new Response(JSON.stringify({
        success: false,
        error: 'This order is already linked to another customer account.'
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (order.customer_id === session.customer.id) {
      return new Response(JSON.stringify({
        success: true,
        message: 'This order is already linked to your account.'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Associate order to current authenticated customer
    await db.prepare('UPDATE orders SET customer_id = ? WHERE id = ?').bind(session.customer.id, order.id).run();

    return new Response(JSON.stringify({
      success: true,
      message: `Order #${order.order_number} has been securely linked to your account!`
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err: any) {
    console.error('Order claim error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to process order claim' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
