import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

const VALID_PAYMENT_STATUSES = ['AWAITING_PAYMENT', 'PAID', 'CANCELLED'] as const;
const VALID_FULFILLMENT_STATUSES = ['NEW', 'CONFIRMED', 'SHIPPED', 'DELIVERED'] as const;

type PaymentStatus = typeof VALID_PAYMENT_STATUSES[number];
type FulfillmentStatus = typeof VALID_FULFILLMENT_STATUSES[number];

const FULFILLMENT_RANKS: Record<FulfillmentStatus, number> = {
  NEW: 0,
  CONFIRMED: 1,
  SHIPPED: 2,
  DELIVERED: 3
};

// GET /api/admin/orders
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
  const statusParam = url.searchParams.get('status') || '';
  const paymentStatusParam = url.searchParams.get('payment_status') || '';
  const fulfillmentStatusParam = url.searchParams.get('fulfillment_status') || '';
  const searchParam = url.searchParams.get('q') || '';

  let sql = 'SELECT * FROM orders WHERE 1=1';
  const binds: any[] = [];

  if (searchParam) {
    sql += ' AND (order_number LIKE ? OR customer_name LIKE ? OR phone LIKE ?)';
    const term = `%${searchParam}%`;
    binds.push(term, term, term);
  }

  if (paymentStatusParam) {
    sql += ' AND payment_status = ?';
    binds.push(paymentStatusParam.toUpperCase());
  }

  if (fulfillmentStatusParam) {
    sql += ' AND fulfillment_status = ?';
    binds.push(fulfillmentStatusParam.toUpperCase());
  }

  if (statusParam && !paymentStatusParam && !fulfillmentStatusParam) {
    const s = statusParam.toLowerCase();
    if (s === 'cancelled') {
      sql += ' AND payment_status = "CANCELLED"';
    } else if (s === 'paid') {
      sql += ' AND payment_status = "PAID"';
    } else if (s === 'awaiting_payment') {
      sql += ' AND payment_status = "AWAITING_PAYMENT"';
    } else if (s === 'pending' || s === 'new') {
      sql += ' AND fulfillment_status = "NEW" AND payment_status != "CANCELLED"';
    } else if (s === 'confirmed') {
      sql += ' AND fulfillment_status = "CONFIRMED" AND payment_status != "CANCELLED"';
    } else if (s === 'dispatched' || s === 'shipped') {
      sql += ' AND fulfillment_status = "SHIPPED" AND payment_status != "CANCELLED"';
    } else if (s === 'delivered') {
      sql += ' AND fulfillment_status = "DELIVERED" AND payment_status != "CANCELLED"';
    }
  }

  sql += ' ORDER BY created_at DESC LIMIT 100';

  try {
    const { results } = await db.prepare(sql).bind(...binds).all();

    const formatted = (results || []).map((o: any) => {
      let shippingAddress = {};
      try {
        shippingAddress = JSON.parse(o.shipping_address_json || '{}');
      } catch {
        shippingAddress = {};
      }
      let addrStr = '';
      if (typeof shippingAddress === 'object' && shippingAddress !== null) {
        addrStr = [
          (shippingAddress as any).address,
          (shippingAddress as any).city,
          (shippingAddress as any).state,
          (shippingAddress as any).pincode
        ].filter(Boolean).join(', ');
      } else {
        addrStr = String(shippingAddress);
      }

      let legacyStatus = 'pending';
      if (o.payment_status === 'CANCELLED') {
        legacyStatus = 'cancelled';
      } else if (o.fulfillment_status === 'DELIVERED') {
        legacyStatus = 'delivered';
      } else if (o.fulfillment_status === 'SHIPPED') {
        legacyStatus = 'dispatched';
      } else if (o.fulfillment_status === 'CONFIRMED') {
        legacyStatus = 'confirmed';
      }

      return {
        ...o,
        status: legacyStatus,
        customer_phone: o.phone,
        shipping_address: addrStr,
        tracking_number: o.awb_number
      };
    });

    return new Response(JSON.stringify({ orders: formatted }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PATCH /api/admin/orders (Update payment_status, fulfillment_status, courier, tracking)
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
    const { 
      id, 
      status, 
      payment_status, 
      fulfillment_status, 
      courier_name, 
      tracking_number, 
      awb_number,
      address_status,
      shipping_address,
      admin_notes
    } = body;

    if (!id) {
      return new Response(JSON.stringify({ error: 'Order ID is required' }), { status: 400 });
    }

    const currentOrder: any = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
    if (!currentOrder) {
      return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404 });
    }

    let targetPaymentStatus: PaymentStatus | undefined;
    let targetFulfillmentStatus: FulfillmentStatus | undefined;

    // Handle explicit payment_status
    if (payment_status) {
      const upper = payment_status.toUpperCase();
      if (!VALID_PAYMENT_STATUSES.includes(upper as PaymentStatus)) {
        return new Response(JSON.stringify({ error: `Invalid payment status: ${payment_status}` }), { status: 400 });
      }
      targetPaymentStatus = upper as PaymentStatus;
    }

    // Handle explicit fulfillment_status
    if (fulfillment_status) {
      const upper = fulfillment_status.toUpperCase();
      if (!VALID_FULFILLMENT_STATUSES.includes(upper as FulfillmentStatus)) {
        return new Response(JSON.stringify({ error: `Invalid fulfillment status: ${fulfillment_status}` }), { status: 400 });
      }
      targetFulfillmentStatus = upper as FulfillmentStatus;
    }

    // Map legacy status if explicit ones are not passed
    if (status && !targetPaymentStatus && !targetFulfillmentStatus) {
      const s = status.toLowerCase();
      if (s === 'cancelled') {
        targetPaymentStatus = 'CANCELLED';
      } else if (s === 'paid') {
        targetPaymentStatus = 'PAID';
      } else if (s === 'awaiting_payment') {
        targetPaymentStatus = 'AWAITING_PAYMENT';
      } else if (s === 'pending' || s === 'new') {
        targetFulfillmentStatus = 'NEW';
      } else if (s === 'confirmed') {
        targetFulfillmentStatus = 'CONFIRMED';
      } else if (s === 'dispatched' || s === 'shipped') {
        targetFulfillmentStatus = 'SHIPPED';
      } else if (s === 'delivered') {
        targetFulfillmentStatus = 'DELIVERED';
      } else {
        return new Response(JSON.stringify({ error: `Unknown status: ${status}` }), { status: 400 });
      }
    }

    // Enforce payment status transitions
    if (targetPaymentStatus && targetPaymentStatus !== currentOrder.payment_status) {
      if (currentOrder.payment_status === 'CANCELLED') {
        return new Response(JSON.stringify({ error: 'Cannot change payment status of a cancelled order' }), { status: 400 });
      }
      if (currentOrder.payment_status === 'PAID' && targetPaymentStatus === 'AWAITING_PAYMENT') {
        return new Response(JSON.stringify({ error: 'Cannot revert a paid order back to awaiting payment' }), { status: 400 });
      }
    }

    // Enforce fulfillment status transitions
    const effectivePayment = targetPaymentStatus || currentOrder.payment_status;
    if (targetFulfillmentStatus && targetFulfillmentStatus !== currentOrder.fulfillment_status) {
      if (effectivePayment === 'CANCELLED') {
        return new Response(JSON.stringify({ error: 'Cannot advance fulfillment status for a cancelled order' }), { status: 400 });
      }
      if (currentOrder.fulfillment_status === 'DELIVERED') {
        return new Response(JSON.stringify({ error: 'Delivered orders cannot be modified' }), { status: 400 });
      }
      const currentRank = FULFILLMENT_RANKS[currentOrder.fulfillment_status as FulfillmentStatus] ?? 0;
      const targetRank = FULFILLMENT_RANKS[targetFulfillmentStatus] ?? 0;

      if (targetRank < currentRank) {
        return new Response(JSON.stringify({
          error: `Cannot revert fulfillment status from ${currentOrder.fulfillment_status} to ${targetFulfillmentStatus}`
        }), { status: 400 });
      }
    }

    const updates: string[] = [];
    const binds: any[] = [];

    if (targetPaymentStatus) {
      updates.push('payment_status = ?');
      binds.push(targetPaymentStatus);
      if (targetPaymentStatus === 'PAID' && currentOrder.payment_status !== 'PAID') {
        updates.push('payment_verified_at = CURRENT_TIMESTAMP');
      }
    }

    if (targetFulfillmentStatus) {
      updates.push('fulfillment_status = ?');
      binds.push(targetFulfillmentStatus);
    }

    if (address_status !== undefined) {
      const upperAddr = String(address_status).toUpperCase();
      if (['PENDING_CONFIRMATION', 'CONFIRMED'].includes(upperAddr)) {
        updates.push('address_status = ?');
        binds.push(upperAddr);
      }
    }

    if (shipping_address !== undefined) {
      const addrJson = typeof shipping_address === 'string' ? shipping_address : JSON.stringify(shipping_address);
      updates.push('shipping_address_json = ?');
      binds.push(addrJson);
    }

    if (admin_notes !== undefined) {
      updates.push('admin_notes = ?');
      binds.push(String(admin_notes));
    }

    const newAwb = awb_number || tracking_number;
    if (newAwb !== undefined) {
      updates.push('awb_number = ?');
      binds.push(newAwb);
    }

    if (courier_name !== undefined) {
      updates.push('courier_name = ?');
      binds.push(courier_name);
    }

    if (updates.length === 0) {
      return new Response(JSON.stringify({ error: 'No valid fields provided to update' }), { status: 400 });
    }

    binds.push(id);
    const updateSql = `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`;
    await db.prepare(updateSql).bind(...binds).run();

    return new Response(JSON.stringify({
      success: true,
      payment_status: targetPaymentStatus || currentOrder.payment_status,
      fulfillment_status: targetFulfillmentStatus || currentOrder.fulfillment_status
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// DELETE /api/admin/orders (Hard delete order - strictly for test cleanup)
export const DELETE: APIRoute = async ({ request, locals }) => {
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
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const orderNumber = url.searchParams.get('order_number');

    if (!id && !orderNumber) {
      return new Response(JSON.stringify({ error: 'id or order_number required' }), { status: 400 });
    }

    if (id) {
      await db.prepare('DELETE FROM orders WHERE id = ?').bind(Number(id)).run();
    } else if (orderNumber) {
      await db.prepare('DELETE FROM orders WHERE order_number = ?').bind(orderNumber).run();
    }

    return new Response(JSON.stringify({ success: true, deleted: true }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
