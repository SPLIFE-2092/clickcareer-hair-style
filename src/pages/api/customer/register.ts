import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
  generateSalt,
  hashPassword,
  createCustomerSession,
  createCustomerSessionCookie,
  checkCustomerRateLimit,
  recordCustomerFailure
} from '../../../lib/customer-auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const clientIp = request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-real-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    if (!checkCustomerRateLimit(`reg_${clientIp}`, 10, 60)) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Too many registration requests. Please wait a minute and try again.'
      }), {
        status: 429,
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

    const { name, email, password, phone } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return new Response(JSON.stringify({ success: false, error: 'Full name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!email || !validateEmail(email)) {
      return new Response(JSON.stringify({ success: false, error: 'A valid email address is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const passCheck = validatePassword(password);
    if (!passCheck.valid) {
      return new Response(JSON.stringify({ success: false, error: passCheck.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const cleanEmail = normalizeEmail(email);
    const cleanPhone = phone ? String(phone).replace(/\D/g, '').slice(-10) : null;

    const runtimeEnv = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as { DB?: D1Database };
    const db = runtimeEnv.DB;

    if (!db) {
      return new Response(JSON.stringify({ success: false, error: 'Database service is currently unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Check if customer already exists
    const existing: any = await db.prepare(
      'SELECT id, email, password_hash FROM customers WHERE email = ?'
    ).bind(cleanEmail).first();

    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);
    let customerId: number;

    if (existing) {
      if (existing.password_hash) {
        recordCustomerFailure(`reg_${clientIp}`);
        return new Response(JSON.stringify({
          success: false,
          error: 'An account with this email already exists. Please log in.'
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      // Customer previously logged in via Google, now adding password credentials
      await db.prepare(`
        UPDATE customers 
        SET password_hash = ?, salt = ?, name = COALESCE(name, ?), phone = COALESCE(phone, ?), updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(passwordHash, salt, name.trim(), cleanPhone, existing.id).run();

      await db.prepare(`
        INSERT OR IGNORE INTO customer_auth_providers (customer_id, provider, provider_user_id)
        VALUES (?, 'password', ?)
      `).bind(existing.id, cleanEmail).run();

      customerId = existing.id;
    } else {
      // Create new customer
      const insertResult = await db.prepare(`
        INSERT INTO customers (email, password_hash, salt, name, phone)
        VALUES (?, ?, ?, ?, ?)
      `).bind(cleanEmail, passwordHash, salt, name.trim(), cleanPhone).run();

      customerId = Number(insertResult.meta?.last_row_id);
      if (!customerId) {
        // Fallback query if last_row_id is not returned
        const created: any = await db.prepare('SELECT id FROM customers WHERE email = ?').bind(cleanEmail).first();
        customerId = created?.id;
      }

      if (!customerId) {
        throw new Error('Failed to create customer account');
      }

      await db.prepare(`
        INSERT INTO customer_auth_providers (customer_id, provider, provider_user_id)
        VALUES (?, 'password', ?)
      `).bind(customerId, cleanEmail).run();
    }

    // Auto-login: Create session
    const userAgent = request.headers.get('user-agent') || undefined;
    const sessionId = await createCustomerSession(db, customerId, clientIp, userAgent);

    const isHttps = request.url.startsWith('https://');
    const cookieHeader = createCustomerSessionCookie(sessionId, isHttps);

    return new Response(JSON.stringify({
      success: true,
      customer: {
        id: customerId,
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone
      }
    }), {
      status: 201,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookieHeader
      }
    });

  } catch (err: any) {
    console.error('Registration error:', err);
    return new Response(JSON.stringify({ success: false, error: err.message || 'Server error during registration' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
