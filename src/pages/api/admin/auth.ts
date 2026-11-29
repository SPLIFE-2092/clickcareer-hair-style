import type { APIRoute } from 'astro';
import { createAdminSessionCookie, createClearAdminSessionCookie } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// In-memory sliding window fallback for instant sub-millisecond edge rate checks
const memoryFailedAttempts = new Map<string, { count: number; firstAttempt: number }>();

function checkMemoryRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = memoryFailedAttempts.get(ip);
  if (!entry) return true;

  // Window: 60 seconds
  if (now - entry.firstAttempt > 60000) {
    memoryFailedAttempts.delete(ip);
    return true;
  }

  return entry.count < 5;
}

function recordMemoryFailure(ip: string) {
  const now = Date.now();
  const entry = memoryFailedAttempts.get(ip);
  if (!entry || now - entry.firstAttempt > 60000) {
    memoryFailedAttempts.set(ip, { count: 1, firstAttempt: now });
  } else {
    entry.count += 1;
  }
}

function clearMemoryFailure(ip: string) {
  memoryFailedAttempts.delete(ip);
}

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const adminPassword = env?.ADMIN_PASSWORD;
  const sessionSecret = env?.SESSION_SECRET || env?.ADMIN_TOKEN;
  const db: D1Database | undefined = env?.DB;

  if (!adminPassword || !sessionSecret) {
    return new Response(JSON.stringify({ error: 'Admin authentication is misconfigured on the server' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Identify client IP
  const clientIp = request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1';

  // 1. Check in-memory rate limiter first
  if (!checkMemoryRateLimit(clientIp)) {
    return new Response(JSON.stringify({
      error: 'Too many failed login attempts. Please wait 60 seconds before trying again.'
    }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '60'
      }
    });
  }

  // 2. Check persistent D1 failed attempt log over the last 60 seconds
  if (db) {
    try {
      const recentFails: any = await db.prepare(`
        SELECT count(*) as fail_count 
        FROM admin_audit_logs 
        WHERE channel = 'api' 
          AND command_or_action = 'ADMIN_LOGIN' 
          AND response_status = 'FAILED' 
          AND ip_address = ? 
          AND created_at >= datetime('now', '-60 seconds')
      `).bind(clientIp).first();

      if (recentFails && recentFails.fail_count >= 5) {
        recordMemoryFailure(clientIp);
        return new Response(JSON.stringify({
          error: 'Too many failed login attempts. Please wait 60 seconds before trying again.'
        }), {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60'
          }
        });
      }
    } catch (auditErr) {
      console.warn('Audit log rate check error:', auditErr);
    }
  }

  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const { password } = body;
  if (!password || typeof password !== 'string') {
    return new Response(JSON.stringify({ error: 'Password is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Constant-time check of password
  const enc = new TextEncoder();
  const a = enc.encode(password);
  const b = enc.encode(adminPassword);
  let match = a.length === b.length;
  const len = Math.max(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < len; i++) {
    diff |= (a[i % a.length] ^ b[i % b.length]);
  }

  if (!match || diff !== 0) {
    recordMemoryFailure(clientIp);

    if (db) {
      try {
        await db.prepare(`
          INSERT INTO admin_audit_logs (actor, actor_id, channel, command_or_action, response_status, ip_address)
          VALUES ('system', 'anonymous', 'api', 'ADMIN_LOGIN', 'FAILED', ?)
        `).bind(clientIp).run();
      } catch (logErr) {
        console.warn('Failed to record login audit failure:', logErr);
      }
    }

    return new Response(JSON.stringify({ error: 'Invalid credentials' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // On successful authentication, reset memory counter & record success
  clearMemoryFailure(clientIp);

  if (db) {
    try {
      await db.prepare(`
        INSERT INTO admin_audit_logs (actor, actor_id, channel, command_or_action, response_status, ip_address)
        VALUES ('admin', 'authorized', 'api', 'ADMIN_LOGIN', 'SUCCESS', ?)
      `).bind(clientIp).run();
    } catch (logErr) {
      console.warn('Failed to record login audit success:', logErr);
    }
  }

  const isHttps = new URL(request.url).protocol === 'https:';
  const cookieHeader = await createAdminSessionCookie(sessionSecret, isHttps);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': cookieHeader
    }
  });
};

export const DELETE: APIRoute = async ({ request }) => {
  const isHttps = new URL(request.url).protocol === 'https:';
  const clearCookieHeader = createClearAdminSessionCookie(isHttps);

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': clearCookieHeader
    }
  });
};
