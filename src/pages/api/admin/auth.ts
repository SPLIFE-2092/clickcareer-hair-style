import type { APIRoute } from 'astro';
import { createAdminSessionCookie, createClearAdminSessionCookie } from '../../../lib/admin-auth';

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const adminPassword = env?.ADMIN_PASSWORD;
  const sessionSecret = env?.SESSION_SECRET || env?.ADMIN_TOKEN;

  if (!adminPassword || !sessionSecret) {
    return new Response(JSON.stringify({ error: 'Admin authentication is misconfigured on the server' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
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
    return new Response(JSON.stringify({ error: 'Invalid credentials' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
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
