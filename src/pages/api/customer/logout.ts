import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import {
  CUSTOMER_COOKIE_NAME,
  parseCookies,
  invalidateCustomerSession,
  clearCustomerSessionCookie
} from '../../../lib/customer-auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
    const db = runtimeEnv.DB;

    const cookies = parseCookies(request);
    const sessionId = cookies[CUSTOMER_COOKIE_NAME];

    if (db && sessionId) {
      await invalidateCustomerSession(db, sessionId);
    }

    const isHttps = request.url.startsWith('https://');
    const clearCookie = clearCustomerSessionCookie(isHttps);

    return new Response(JSON.stringify({ success: true, message: 'Logged out successfully' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': clearCookie
      }
    });
  } catch (err: any) {
    console.error('Logout error:', err);
    return new Response(JSON.stringify({ success: false, error: err.message || 'Error logging out' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
