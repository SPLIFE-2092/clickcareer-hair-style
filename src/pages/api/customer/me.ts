import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { getCustomerSession } from '../../../lib/customer-auth';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
    const db = runtimeEnv.DB;

    const session = await getCustomerSession(request, db);

    if (!session) {
      return new Response(JSON.stringify({
        authenticated: false,
        customer: null
      }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, max-age=0'
        }
      });
    }

    return new Response(JSON.stringify({
      authenticated: true,
      customer: session.customer
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, max-age=0'
      }
    });

  } catch (err: any) {
    return new Response(JSON.stringify({
      authenticated: false,
      error: err.message || 'Error checking session'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
