import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../lib/admin-auth';

export const prerender = false;

export const GET: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const db = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'DB binding is null or undefined in runtime' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const tableRes = await db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const countRes = await db.prepare("SELECT COUNT(*) as c FROM products").first();
    return new Response(JSON.stringify({
      tables: tableRes?.results,
      products_count: countRes
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
