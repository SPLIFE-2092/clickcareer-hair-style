/**
 * SkyHair Customer Authentication & Cryptographic Session Engine
 * Implements OWASP-compliant PBKDF2-HMAC-SHA256 password hashing (100,000 iterations),
 * cryptographically secure session management, and rate limiting for Cloudflare Workers & D1.
 */

import type { D1Database } from '@cloudflare/workers-types';

export const CUSTOMER_COOKIE_NAME = 'skyhair_customer_session';

// OWASP Recommended parameters for PBKDF2-HMAC-SHA256
// 100,000 iterations executes in ~10-15ms in Cloudflare Workers V8 isolates, safely within CPU budgets.
export const PBKDF2_ITERATIONS = 100000;
export const PBKDF2_KEY_LENGTH = 256; // bits (32 bytes)
export const SESSION_EXPIRY_DAYS = 30;

export interface Customer {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  avatar_url: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface AuthenticatedCustomerSession {
  sessionId: string;
  customer: Customer;
}

/**
 * Convert byte array to hexadecimal string
 */
export function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const byteArray = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let hexString = '';
  for (let i = 0; i < byteArray.length; i++) {
    hexString += byteArray[i].toString(16).padStart(2, '0');
  }
  return hexString;
}

/**
 * Convert hexadecimal string to Uint8Array
 */
export function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Constant-time string equality test to prevent timing side-channel attacks
 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Generate a cryptographically secure random salt (16 bytes hex)
 */
export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bufferToHex(bytes);
}

/**
 * Generate a cryptographically secure random session token (32 bytes hex)
 */
export function generateSessionId(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bufferToHex(bytes);
}

/**
 * Hash password using PBKDF2-HMAC-SHA256 with provided salt
 */
export async function hashPassword(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const saltBytes = hexToBuffer(saltHex);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as any,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    passwordKey,
    PBKDF2_KEY_LENGTH
  );

  return bufferToHex(derivedBits);
}

/**
 * Verify plaintext password against stored hash and salt in constant time
 */
export async function verifyPassword(password: string, storedHash: string, saltHex: string): Promise<boolean> {
  try {
    const computedHash = await hashPassword(password, saltHex);
    return timingSafeEqual(computedHash, storedHash);
  } catch {
    return false;
  }
}

/**
 * Password validation rule: min 8 characters, at least 1 letter and 1 number/symbol
 */
export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long' };
  }
  if (!/[A-Za-z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one letter' };
  }
  if (!/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one number or special character' };
  }
  return { valid: true };
}

/**
 * Email validation and normalization
 */
export function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}

export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

/**
 * Create a new customer session in D1 and return the session ID
 */
export async function createCustomerSession(
  db: D1Database,
  customerId: number,
  clientIp?: string,
  userAgent?: string
): Promise<string> {
  const sessionId = generateSessionId();
  const expiresAt = new Date(Date.now() + SESSION_EXPIRY_DAYS * 24 * 60 * 60 * 1000).toISOString();

  await db.prepare(`
    INSERT INTO customer_sessions (id, customer_id, expires_at, ip_address, user_agent)
    VALUES (?, ?, ?, ?, ?)
  `).bind(sessionId, customerId, expiresAt, clientIp || null, userAgent || null).run();

  return sessionId;
}

/**
 * Format the Set-Cookie header string for customer session
 */
export function createCustomerSessionCookie(sessionId: string, isHttps: boolean): string {
  const maxAge = SESSION_EXPIRY_DAYS * 24 * 60 * 60;
  const secureFlag = isHttps ? '; Secure' : '';
  return `${CUSTOMER_COOKIE_NAME}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`;
}

/**
 * Format the Set-Cookie header string to clear customer session
 */
export function clearCustomerSessionCookie(isHttps: boolean): string {
  const secureFlag = isHttps ? '; Secure' : '';
  return `${CUSTOMER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;
}

/**
 * Extract cookies from Request header
 */
export function parseCookies(request: Request): Record<string, string> {
  const cookieHeader = request.headers.get('cookie') || '';
  const cookies: Record<string, string> = {};
  cookieHeader.split(';').forEach(cookie => {
    const parts = cookie.trim().split('=');
    if (parts.length >= 2) {
      cookies[parts[0]] = parts.slice(1).join('=');
    }
  });
  return cookies;
}

/**
 * Authenticate customer from request cookie and verify against D1 customer_sessions
 */
export async function getCustomerSession(
  request: Request,
  db?: D1Database
): Promise<AuthenticatedCustomerSession | null> {
  if (!db) return null;

  const cookies = parseCookies(request);
  const sessionId = cookies[CUSTOMER_COOKIE_NAME];
  if (!sessionId || typeof sessionId !== 'string' || sessionId.length !== 64) {
    return null;
  }

  try {
    const row: any = await db.prepare(`
      SELECT 
        cs.id as session_id,
        cs.customer_id,
        cs.expires_at,
        c.id,
        c.email,
        c.name,
        c.phone,
        c.avatar_url,
        c.is_active,
        c.created_at,
        c.updated_at
      FROM customer_sessions cs
      JOIN customers c ON cs.customer_id = c.id
      WHERE cs.id = ? 
        AND cs.expires_at > datetime('now')
        AND c.is_active = 1
    `).bind(sessionId).first();

    if (!row) {
      return null;
    }

    return {
      sessionId: row.session_id,
      customer: {
        id: row.id,
        email: row.email,
        name: row.name,
        phone: row.phone,
        avatar_url: row.avatar_url,
        is_active: row.is_active,
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    };
  } catch (err) {
    console.error('Customer session lookup error:', err);
    return null;
  }
}

/**
 * Invalidate a single customer session (Logout)
 */
export async function invalidateCustomerSession(db: D1Database, sessionId: string): Promise<void> {
  try {
    await db.prepare('DELETE FROM customer_sessions WHERE id = ?').bind(sessionId).run();
  } catch (err) {
    console.warn('Error deleting customer session:', err);
  }
}

/**
 * Invalidate all sessions for a customer (Logout from all devices)
 */
export async function invalidateAllCustomerSessions(db: D1Database, customerId: number): Promise<void> {
  try {
    await db.prepare('DELETE FROM customer_sessions WHERE customer_id = ?').bind(customerId).run();
  } catch (err) {
    console.warn('Error clearing all customer sessions:', err);
  }
}

// In-memory sliding window rate limiter for edge requests (per isolate)
const failedAttempts = new Map<string, { count: number; firstAttempt: number }>();

export function checkCustomerRateLimit(identifier: string, maxAttempts = 5, windowSeconds = 60): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(identifier);
  if (!entry) return true;

  if (now - entry.firstAttempt > windowSeconds * 1000) {
    failedAttempts.delete(identifier);
    return true;
  }

  return entry.count < maxAttempts;
}

export function recordCustomerFailure(identifier: string, windowSeconds = 60): void {
  const now = Date.now();
  const entry = failedAttempts.get(identifier);
  if (!entry || now - entry.firstAttempt > windowSeconds * 1000) {
    failedAttempts.set(identifier, { count: 1, firstAttempt: now });
  } else {
    entry.count += 1;
  }
}

export function clearCustomerFailure(identifier: string): void {
  failedAttempts.delete(identifier);
}
