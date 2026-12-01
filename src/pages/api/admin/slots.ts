import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// GET /api/admin/slots?date=YYYY-MM-DD&branch=...
// Lists all blocked slots and booking counts per time slot
export const GET: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  const url = new URL(request.url);
  const date = url.searchParams.get('date');
  const branch = url.searchParams.get('branch');

  if (!date) {
    return new Response(JSON.stringify({ error: 'Date is required' }), { status: 400 });
  }

  try {
    // 1. Get blocked slots for this date and branch
    let blockQuery = 'SELECT * FROM blocked_slots WHERE slot_date = ?';
    const blockBinds: any[] = [date];
    if (branch) {
      blockQuery += ' AND (location = ? OR location = "ALL")';
      blockBinds.push(branch);
    }
    const { results: blockedResults } = await db.prepare(blockQuery).bind(...blockBinds).all();

    // 2. Get booking counts grouped by time slot
    let apptQuery = 'SELECT visit_time, COUNT(*) as booking_count FROM appointments WHERE visit_date = ? AND status != "CANCELLED"';
    const apptBinds: any[] = [date];
    if (branch) {
      apptQuery += ' AND branch = ?';
      apptBinds.push(branch);
    }
    apptQuery += ' GROUP BY visit_time';

    const { results: apptResults } = await db.prepare(apptQuery).bind(...apptBinds).all();
    const countMap: Record<string, number> = {};
    (apptResults || []).forEach((r: any) => {
      countMap[r.visit_time] = Number(r.booking_count);
    });

    return new Response(JSON.stringify({
      date,
      branch: branch || 'all',
      blockedSlots: blockedResults || [],
      slotBookingCounts: countMap
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// POST /api/admin/slots (Block a slot or full day)
export const POST: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  try {
    const body = await request.json();
    const { location, slot_date, time_slot, reason } = body;

    if (!location || !slot_date || !time_slot) {
      return new Response(JSON.stringify({ error: 'location, slot_date, and time_slot are required' }), { status: 400 });
    }

    await db.prepare(`
      INSERT INTO blocked_slots (location, slot_date, time_slot, reason)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(location, slot_date, time_slot) DO UPDATE SET
        reason = excluded.reason,
        created_at = datetime('now')
    `).bind(location, slot_date, time_slot, reason || 'Studio closed / reserved').run();

    return new Response(JSON.stringify({ success: true, message: `Slot ${time_slot} blocked successfully.` }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// DELETE /api/admin/slots (Reopen a slot or full day)
export const DELETE: APIRoute = async ({ request, locals }) => {
  const env = (locals as any)?.runtime?.env || (globalThis as any).process?.env || {};
  const isAuthed = await verifyAdminSession(request, env);
  if (!isAuthed) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const db: D1Database = env.DB;
  if (!db) {
    return new Response(JSON.stringify({ error: 'Database not bound' }), { status: 503 });
  }

  try {
    const body = await request.json();
    const { location, slot_date, time_slot, id } = body;

    if (id) {
      await db.prepare('DELETE FROM blocked_slots WHERE id = ?').bind(id).run();
    } else if (location && slot_date && time_slot) {
      await db.prepare(`
        DELETE FROM blocked_slots 
        WHERE location = ? AND slot_date = ? AND time_slot = ?
      `).bind(location, slot_date, time_slot).run();
    } else {
      return new Response(JSON.stringify({ error: 'Provide either id or (location, slot_date, time_slot)' }), { status: 400 });
    }

    return new Response(JSON.stringify({ success: true, message: 'Slot reopened successfully.' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
