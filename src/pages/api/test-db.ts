import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const db = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'DB binding is null or undefined in runtime' }), {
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
    return new Response(JSON.stringify({ error: err.message, stack: err.stack }), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
