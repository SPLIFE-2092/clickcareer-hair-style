import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const env = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as Record<string, string>;
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;

  const url = new URL(request.url);
  const rawReturnTo = url.searchParams.get('return_to') || '/account';
  // Prevent open redirect: must be a local relative path
  const returnTo = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '/account';

  // Check if Google OAuth credentials exist
  if (!clientId || !clientSecret || clientId.includes('YOUR_')) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: `/account/login?notice=${encodeURIComponent('Google Sign-In is currently in setup mode. Please use email & password to sign in.')}`
      }
    });
  }

  // Derive redirect URI
  const defaultRedirectUri = `${url.origin}/api/auth/google/callback`;
  const redirectUri = env.GOOGLE_REDIRECT_URI || defaultRedirectUri;

  // Generate cryptographic state (32 random bytes hex)
  const stateBytes = new Uint8Array(32);
  crypto.getRandomValues(stateBytes);
  let state = '';
  for (let i = 0; i < stateBytes.length; i++) {
    state += stateBytes[i].toString(16).padStart(2, '0');
  }

  const isHttps = url.protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';

  // Google OAuth 2.0 Authorization Endpoint
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId.trim());
  googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('state', state);
  googleAuthUrl.searchParams.set('access_type', 'online');
  googleAuthUrl.searchParams.set('prompt', 'select_account');

  const headers = new Headers();
  headers.set('Location', googleAuthUrl.toString());
  headers.append('Set-Cookie', `skyhair_oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`);
  headers.append('Set-Cookie', `skyhair_oauth_return=${encodeURIComponent(returnTo)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`);

  return new Response(null, {
    status: 302,
    headers
  });
};
