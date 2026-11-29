import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../../lib/customer-auth';

export const prerender = false;

// DELETE /api/customer/wishlist/[productId]
export const DELETE: APIRoute = async ({ params, request, locals }) => {
  const productId = Number(params.productId);
  if (!productId || isNaN(productId)) {
    return new Response(JSON.stringify({ success: false, error: 'Invalid product ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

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
    await db.prepare(`
      DELETE FROM customer_wishlist 
      WHERE customer_id = ? AND product_id = ?
    `).bind(session.customer.id, productId).run();

    return new Response(JSON.stringify({
      success: true,
      message: 'Product removed from wishlist'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Remove wishlist error:', err);
    return new Response(JSON.stringify({ success: false, error: 'Failed to remove from wishlist' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
