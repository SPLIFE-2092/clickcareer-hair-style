import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';

export const prerender = false;

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const mediaBucket = env.MEDIA;
  if (!mediaBucket) {
    return new Response(JSON.stringify({ error: 'R2 storage (env.MEDIA) is not configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return new Response(JSON.stringify({ error: 'No file provided in form-data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return new Response(JSON.stringify({ error: `Invalid file type: ${file.type}. Allowed: JPEG, PNG, WEBP` }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (file.size > MAX_FILE_SIZE) {
      return new Response(JSON.stringify({ error: 'File size exceeds maximum allowed limit (5MB)' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Generate safe key
    const ext = file.name.split('.').pop()?.toLowerCase() || 'webp';
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const key = `products/${timestamp}-${randomSuffix}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();

    await mediaBucket.put(key, arrayBuffer, {
      httpMetadata: {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });

    const publicUrl = env.R2_PUBLIC_URL 
      ? `${env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`
      : `/api/media/${key}`;

    return new Response(JSON.stringify({
      success: true,
      key,
      url: publicUrl
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: `Upload failed: ${err.message}` }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
