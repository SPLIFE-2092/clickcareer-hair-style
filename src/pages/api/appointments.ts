import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';

export const prerender = false;

// Allowed Base Types
const VALID_BASE_TYPES = [
  'French Lace',
  'Monofilament',
  'Monofilament Mesh',
  'Polyurethane (PIJ)',
  'Silk Base',
  'Swiss Lace',
  'Thin Skin',
  'Wig'
];

// Allowed Branches / Consultation Types
const VALID_BRANCHES = [
  'Online Video Consultation (At Home)',
  'Ripon Street',
  'Eliot Road',
  'Park Street'
];

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtime = (locals as any).runtime;
    const db: D1Database = runtime?.env?.DB;

    if (!db) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Database unavailable'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const body = await request.json();
    const {
      fullName,
      mobile,
      visitDate,
      visitTime,
      baseTypes,
      branch,
      comments
    } = body;

    // Server-side Validations
    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please enter a valid full name.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Clean and validate Indian mobile number (+91 or 10 digits)
    const cleanedMobile = (mobile || '').replace(/[\s\-\+]/g, '');
    const mobileDigits = cleanedMobile.startsWith('91') && cleanedMobile.length === 12
      ? cleanedMobile.slice(2)
      : cleanedMobile;

    if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please enter a valid 10-digit Indian mobile number.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Visit Date validation
    if (!visitDate || !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please select a valid visit date.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Visit Time validation
    if (!visitTime || typeof visitTime !== 'string' || visitTime.trim().length === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please select a preferred consultation time.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Branch validation
    if (!branch || !VALID_BRANCHES.includes(branch)) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please select an authorized consultation type or studio branch.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Base types filter
    const selectedBases = Array.isArray(baseTypes)
      ? baseTypes.filter((b: string) => VALID_BASE_TYPES.includes(b))
      : [];

    const formattedMobile = `+91 ${mobileDigits}`;
    const appointmentNumber = `APT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    // Safe Parameterized SQL execution
    const insertResult = await db.prepare(`
      INSERT INTO appointments (
        appointment_number,
        customer_name,
        mobile,
        visit_date,
        visit_time,
        base_types_json,
        branch,
        comments,
        status,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', datetime('now'))
    `).bind(
      appointmentNumber,
      fullName.trim(),
      formattedMobile,
      visitDate,
      visitTime.trim(),
      JSON.stringify(selectedBases),
      branch,
      (comments || '').trim().slice(0, 1000)
    ).run();

    if (!insertResult.success) {
      throw new Error('D1 insert query failed');
    }

    return new Response(JSON.stringify({
      success: true,
      appointmentNumber,
      message: 'Your appointment request has been recorded. Our studio team will call or message via WhatsApp to confirm your schedule.'
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message || 'Internal server error while booking appointment.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
