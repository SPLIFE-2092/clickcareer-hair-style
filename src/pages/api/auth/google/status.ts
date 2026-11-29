import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const env = ((locals as any).runtime?.env || (globalThis as any).process?.env || {}) as Record<string, string>;
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;

  const isConfigured = Boolean(
    clientId && 
    clientSecret && 
    clientId.trim().length > 0 && 
    clientSecret.trim().length > 0 &&
    !clientId.includes('YOUR_')
  );

  return new Response(JSON.stringify({
    configured: isConfigured,
    provider: 'google'
  }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=60'
    }
  });
};
