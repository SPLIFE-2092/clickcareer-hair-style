import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import {
  normalizeEmail,
  validateEmail,
  verifyPassword,
  createCustomerSession,
  createCustomerSessionCookie,
  checkCustomerRateLimit,
  recordCustomerFailure,
  clearCustomerFailure
} from '../../../lib/customer-auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const clientIp = request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-real-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ success: false, error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { email, password } = body;

    if (!email || !validateEmail(email)) {
      return new Response(JSON.stringify({ success: false, error: 'Please enter a valid email address' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!password || typeof password !== 'string') {
      return new Response(JSON.stringify({ success: false, error: 'Password is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const cleanEmail = normalizeEmail(email);
    const rateLimitKey = `login_${clientIp}_${cleanEmail}`;

    if (!checkCustomerRateLimit(rateLimitKey, 5, 60)) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Too many failed login attempts. Please wait 60 seconds before trying again.'
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '60'
        }
      });
    }

    const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
    const db = runtimeEnv.DB;

    if (!db) {
      return new Response(JSON.stringify({ success: false, error: 'Database service is currently unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const customer: any = await db.prepare(`
      SELECT id, email, password_hash, salt, name, phone, avatar_url, is_active
      FROM customers
      WHERE email = ?
    `).bind(cleanEmail).first();

    if (!customer) {
      recordCustomerFailure(rateLimitKey);
      return new Response(JSON.stringify({
        success: false,
        error: 'Invalid email or password. Please check your credentials.'
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (customer.is_active === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: 'This account has been deactivated. Please contact support.'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!customer.password_hash || !customer.salt) {
      return new Response(JSON.stringify({
        success: false,
        error: 'This account was created via Google Sign-In. Please sign in using Google.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const isMatch = await verifyPassword(password, customer.password_hash, customer.salt);
    if (!isMatch) {
      recordCustomerFailure(rateLimitKey);
      return new Response(JSON.stringify({
        success: false,
        error: 'Invalid email or password. Please check your credentials.'
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Password verified! Clear rate limit failures
    clearCustomerFailure(rateLimitKey);

    const userAgent = request.headers.get('user-agent') || undefined;
    const sessionId = await createCustomerSession(db, customer.id, clientIp, userAgent);

    const isHttps = request.url.startsWith('https://');
    const cookieHeader = createCustomerSessionCookie(sessionId, isHttps);

    return new Response(JSON.stringify({
      success: true,
      customer: {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        phone: customer.phone,
        avatar_url: customer.avatar_url
      }
    }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookieHeader
      }
    });

  } catch (err: any) {
    console.error('Login error:', err);
    return new Response(JSON.stringify({ success: false, error: err.message || 'Server error during login' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
