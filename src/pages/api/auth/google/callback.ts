import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import {
  parseCookies,
  normalizeEmail,
  createCustomerSession,
  createCustomerSessionCookie,
  timingSafeEqual
} from '../../../../lib/customer-auth';

export const prerender = false;

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

export const GET: APIRoute = async ({ request, locals }) => {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const oauthError = url.searchParams.get('error');

  const cookies = parseCookies(request);
  const savedState = cookies['skyhair_oauth_state'];
  const rawReturnTo = cookies['skyhair_oauth_return'] ? decodeURIComponent(cookies['skyhair_oauth_return']) : '/account';
  const returnTo = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/account';

  const isHttps = url.protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';

  const clearOauthCookies = (headers: Headers) => {
    headers.append('Set-Cookie', `skyhair_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`);
    headers.append('Set-Cookie', `skyhair_oauth_return=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`);
  };

  if (oauthError || !code) {
    const headers = new Headers({
      Location: `/account/login?error=${encodeURIComponent(oauthError || 'Google authentication was cancelled.')}`
    });
    clearOauthCookies(headers);
    return new Response(null, { status: 302, headers });
  }

  // Validate state token against CSRF
  if (!state || !savedState || !timingSafeEqual(state, savedState)) {
    const headers = new Headers({
      Location: `/account/login?error=${encodeURIComponent('Security verification failed (state mismatch). Please try again.')}`
    });
    clearOauthCookies(headers);
    return new Response(null, { status: 302, headers });
  }

  const env = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as Record<string, any>;
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  const redirectUri = env.GOOGLE_REDIRECT_URI || `${url.origin}/api/auth/google/callback`;
  const db: D1Database | undefined = env.DB;

  if (!clientId || !clientSecret || !db) {
    const headers = new Headers({
      Location: `/account/login?error=${encodeURIComponent('Google authentication service is temporarily unavailable.')}`
    });
    clearOauthCookies(headers);
    return new Response(null, { status: 302, headers });
  }

  try {
    // 1. Exchange authorization code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId.trim(),
        client_secret: clientSecret.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error('Google token exchange error:', errBody);
      const headers = new Headers({
        Location: `/account/login?error=${encodeURIComponent('Failed to exchange authorization code with Google.')}`
      });
      clearOauthCookies(headers);
      return new Response(null, { status: 302, headers });
    }

    const tokenData: any = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // 2. Fetch authenticated user profile from Google OpenID userinfo
    const userinfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!userinfoResponse.ok) {
      const headers = new Headers({
        Location: `/account/login?error=${encodeURIComponent('Failed to retrieve user profile from Google.')}`
      });
      clearOauthCookies(headers);
      return new Response(null, { status: 302, headers });
    }

    const googleUser: GoogleUserInfo = await userinfoResponse.json();

    if (!googleUser.email || !googleUser.sub) {
      const headers = new Headers({
        Location: `/account/login?error=${encodeURIComponent('Google did not provide a valid email address.')}`
      });
      clearOauthCookies(headers);
      return new Response(null, { status: 302, headers });
    }

    const cleanEmail = normalizeEmail(googleUser.email);
    const googleSub = googleUser.sub;
    const name = googleUser.name?.trim() || cleanEmail.split('@')[0];
    const avatarUrl = googleUser.picture || null;

    // 3. Resolve or link customer in D1
    let customerId: number;

    // Check if Google provider already linked
    const existingProvider: any = await db.prepare(`
      SELECT customer_id FROM customer_auth_providers
      WHERE provider = 'google' AND provider_user_id = ?
    `).bind(googleSub).first();

    if (existingProvider) {
      customerId = existingProvider.customer_id;
      // Update avatar if not present
      if (avatarUrl) {
        await db.prepare(`
          UPDATE customers 
          SET avatar_url = COALESCE(avatar_url, ?), updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(avatarUrl, customerId).run();
      }
    } else {
      // Check if customer exists with same verified email
      const existingCustomer: any = await db.prepare(`
        SELECT id, name, avatar_url FROM customers WHERE email = ?
      `).bind(cleanEmail).first();

      if (existingCustomer) {
        customerId = existingCustomer.id;
        // Link Google provider to existing customer
        await db.prepare(`
          INSERT OR IGNORE INTO customer_auth_providers (customer_id, provider, provider_user_id)
          VALUES (?, 'google', ?)
        `).bind(customerId, googleSub).run();

        if (avatarUrl && !existingCustomer.avatar_url) {
          await db.prepare(`
            UPDATE customers SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
          `).bind(avatarUrl, customerId).run();
        }
      } else {
        // Create new customer and link Google provider
        const insertRes = await db.prepare(`
          INSERT INTO customers (email, name, avatar_url)
          VALUES (?, ?, ?)
        `).bind(cleanEmail, name, avatarUrl).run();

        customerId = Number(insertRes.meta?.last_row_id);
        if (!customerId) {
          const row: any = await db.prepare('SELECT id FROM customers WHERE email = ?').bind(cleanEmail).first();
          customerId = row?.id;
        }

        if (!customerId) {
          throw new Error('Could not establish customer record from Google Sign-In');
        }

        await db.prepare(`
          INSERT INTO customer_auth_providers (customer_id, provider, provider_user_id)
          VALUES (?, 'google', ?)
        `).bind(customerId, googleSub).run();
      }
    }

    // 4. Create customer session
    const clientIp = request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-real-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';
    const userAgent = request.headers.get('user-agent') || undefined;

    const sessionId = await createCustomerSession(db, customerId, clientIp, userAgent);
    const sessionCookie = createCustomerSessionCookie(sessionId, isHttps);

    const headers = new Headers({
      Location: returnTo
    });
    headers.append('Set-Cookie', sessionCookie);
    clearOauthCookies(headers);

    return new Response(null, { status: 302, headers });

  } catch (err: any) {
    console.error('OAuth callback processing error:', err);
    const headers = new Headers({
      Location: `/account/login?error=${encodeURIComponent(err.message || 'Error completing Google Sign-In.')}`
    });
    clearOauthCookies(headers);
    return new Response(null, { status: 302, headers });
  }
};
