// Web Crypto HMAC-SHA256 Session Helper for Admin Dashboard

const COOKIE_NAME = 'shamim_admin_session';

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function bufferToHex(buffer: ArrayBuffer): string {
  const byteArray = new Uint8Array(buffer);
  let hexString = '';
  for (let i = 0; i < byteArray.length; i++) {
    hexString += byteArray[i].toString(16).padStart(2, '0');
  }
  return hexString;
}

// Constant-time string comparison using Web Crypto timing-safe pattern
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export async function createAdminSessionCookie(secret: string, isHttps: boolean): Promise<string> {
  const key = await getCryptoKey(secret);
  const enc = new TextEncoder();

  const payload = JSON.stringify({
    role: 'admin',
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  const payloadBase64 = btoa(payload);
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadBase64));
  const signatureHex = bufferToHex(signatureBuffer);

  const cookieValue = `${payloadBase64}.${signatureHex}`;
  const maxAge = 7 * 24 * 60 * 60; // 7 days
  const secureFlag = isHttps ? '; Secure' : '';

  return `${COOKIE_NAME}=${cookieValue}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureFlag}`;
}

export function createClearAdminSessionCookie(isHttps: boolean): string {
  const secureFlag = isHttps ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag}`;
}

export async function verifyAdminSession(request: Request, env: any): Promise<boolean> {
  const method = request.method.toUpperCase();
  // Check Origin for mutating requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const origin = request.headers.get('origin');
    if (origin) {
      try {
        const originUrl = new URL(origin);
        const reqUrl = new URL(request.url);
        if (originUrl.host !== reqUrl.host) {
          return false; // Reject cross-site mutating requests
        }
      } catch {
        return false;
      }
    }
  }

  const sessionSecret = env?.SESSION_SECRET || env?.ADMIN_TOKEN;
  if (!sessionSecret) {
    return false; // Fail closed if no secret is configured
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map(c => {
      const parts = c.trim().split('=');
      return [parts[0], parts.slice(1).join('=')];
    })
  );

  const token = cookies[COOKIE_NAME];
  if (!token) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadBase64, signatureHex] = parts;

  try {
    const key = await getCryptoKey(sessionSecret);
    const enc = new TextEncoder();
    const expectedSigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadBase64));
    const expectedSigHex = bufferToHex(expectedSigBuffer);

    if (!timingSafeEqual(signatureHex, expectedSigHex)) {
      return false;
    }

    const payload = JSON.parse(atob(payloadBase64));
    if (!payload.exp || Date.now() > payload.exp) {
      return false; // Expired
    }

    return payload.role === 'admin';
  } catch (err) {
    return false;
  }
}
