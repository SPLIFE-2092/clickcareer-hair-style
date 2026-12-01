import type { APIRoute } from 'astro';
import { verifyAdminSession } from '../../../lib/admin-auth';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

const VALID_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'] as const;

// GET /api/admin/appointments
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
  const statusParam = url.searchParams.get('status') || '';
  const dateParam = url.searchParams.get('date') || '';
  const branchParam = url.searchParams.get('branch') || '';
  const searchParam = url.searchParams.get('q') || '';

  let sql = 'SELECT * FROM appointments WHERE 1=1';
  const binds: any[] = [];

  if (searchParam) {
    sql += ' AND (appointment_number LIKE ? OR customer_name LIKE ? OR mobile LIKE ?)';
    const term = `%${searchParam}%`;
    binds.push(term, term, term);
  }

  if (statusParam) {
    sql += ' AND status = ?';
    binds.push(statusParam.toUpperCase());
  }

  if (dateParam) {
    sql += ' AND visit_date = ?';
    binds.push(dateParam);
  }

  if (branchParam) {
    sql += ' AND branch = ?';
    binds.push(branchParam);
  }

  sql += ' ORDER BY visit_date DESC, visit_time ASC, id DESC LIMIT 200';

  try {
    const { results } = await db.prepare(sql).bind(...binds).all();

    const formatted = (results || []).map((a: any) => {
      let baseTypes: string[] = [];
      try {
        baseTypes = JSON.parse(a.base_types_json || '[]');
      } catch {
        baseTypes = [];
      }

      let addons: any[] = [];
      try {
        addons = JSON.parse(a.addons_json || '[]');
      } catch {
        addons = [];
      }

      return {
        id: a.id,
        appointment_number: a.appointment_number,
        customer_name: a.customer_name,
        mobile: a.mobile,
        visit_date: a.visit_date,
        visit_time: a.visit_time,
        branch: a.branch,
        status: a.status,
        booking_type: a.booking_type || 'CONSULTATION',
        service_id: a.service_id,
        service_name: a.service_name || 'Studio Consultation',
        estimated_price: a.estimated_price || 'Included',
        addons,
        base_types: baseTypes,
        comments: a.comments,
        address_line: a.address_line || null,
        city: a.city || null,
        pincode: a.pincode || null,
        created_at: a.created_at,
        updated_at: a.updated_at
      };
    });

    return new Response(JSON.stringify({ appointments: formatted }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// PATCH /api/admin/appointments (update status)
export const PATCH: APIRoute = async ({ request, locals }) => {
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
    const { id, status } = body;

    if (!id || !status) {
      return new Response(JSON.stringify({ error: 'id and status are required' }), { status: 400 });
    }

    if (!VALID_STATUSES.includes(status.toUpperCase())) {
      return new Response(JSON.stringify({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` }), { status: 400 });
    }

    const res = await db.prepare(`
      UPDATE appointments 
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(status.toUpperCase(), id).run();

    if (!res.success) {
      throw new Error('Update failed');
    }

    return new Response(JSON.stringify({ success: true, status: status.toUpperCase() }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};

// POST /api/admin/appointments (create manual/walk-in appointment from admin)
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
    const {
      customer_name,
      mobile,
      visit_date,
      visit_time,
      branch,
      booking_type = 'MAINTENANCE',
      service_name = 'Regular Monthly Service',
      estimated_price = '₹1,000',
      comments = 'Manual Walk-In / Phone booking',
      status = 'CONFIRMED'
    } = body;

    if (!customer_name || !mobile || !visit_date || !visit_time || !branch) {
      return new Response(JSON.stringify({ error: 'Missing required booking fields' }), { status: 400 });
    }

    const appointmentNumber = `APT-ADM-${Date.now().toString().slice(-6)}`;

    await db.prepare(`
      INSERT INTO appointments (
        appointment_number,
        customer_name,
        mobile,
        visit_date,
        visit_time,
        branch,
        base_types_json,
        comments,
        status,
        booking_type,
        service_name,
        estimated_price,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      appointmentNumber,
      customer_name.trim(),
      mobile.trim(),
      visit_date,
      visit_time,
      branch,
      comments,
      status.toUpperCase(),
      booking_type,
      service_name,
      estimated_price
    ).run();

    return new Response(JSON.stringify({ success: true, appointmentNumber }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
