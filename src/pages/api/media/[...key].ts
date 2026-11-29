import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ params, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const mediaBucket = env.MEDIA;
  const key = params.key;

  if (!key) {
    return new Response('Not found', { status: 404 });
  }

  if (!mediaBucket) {
    return new Response('Storage not bound', { status: 503 });
  }

  try {
    const object = await mediaBucket.get(key);
    if (!object) {
      return new Response('Image not found', { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    return new Response(object.body, {
      status: 200,
      headers
    });
  } catch (err: any) {
    return new Response(`Error retrieving media: ${err.message}`, { status: 500 });
  }
};
