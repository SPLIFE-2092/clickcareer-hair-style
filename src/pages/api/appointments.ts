import type { APIRoute } from 'astro';
import type { D1Database } from '@cloudflare/workers-types';
import { CONSULTATIONS, MAINTENANCE_TIERS, SERVICE_ADDONS } from '../../data/services';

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
  'Doorstep / At-Home Kolkata'
];

// Helper: safe ensure tables/columns exist in local/dev/runtime environments
async function ensureSchema(db: D1Database) {
  try {
    await db.prepare(`
      CREATE TABLE IF NOT EXISTS blocked_slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        location TEXT NOT NULL,
        slot_date TEXT NOT NULL,
        time_slot TEXT NOT NULL,
        reason TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(location, slot_date, time_slot)
      )
    `).run();
  } catch (e) {
    // ignore
  }

  // Ensure new columns exist on appointments
  const columnsToAdd = [
    "ALTER TABLE appointments ADD COLUMN booking_type TEXT NOT NULL DEFAULT 'CONSULTATION'",
    "ALTER TABLE appointments ADD COLUMN service_id TEXT",
    "ALTER TABLE appointments ADD COLUMN service_name TEXT",
    "ALTER TABLE appointments ADD COLUMN addons_json TEXT",
    "ALTER TABLE appointments ADD COLUMN estimated_price TEXT",
    "ALTER TABLE appointments ADD COLUMN address_line TEXT",
    "ALTER TABLE appointments ADD COLUMN city TEXT",
    "ALTER TABLE appointments ADD COLUMN pincode TEXT"
  ];

  for (const colSql of columnsToAdd) {
    try {
      await db.prepare(colSql).run();
    } catch {
      // column already exists
    }
  }
}

// GET /api/appointments?date=YYYY-MM-DD&location=...
// Returns only the manually blocked time slots for that branch and date
export const GET: APIRoute = async ({ request, locals }) => {
  try {
    const runtime = (locals as any)?.runtime;
    const db: D1Database = runtime?.env?.DB || (globalThis as any).process?.env?.DB;

    if (!db) {
      return new Response(JSON.stringify({ success: false, error: 'Database unavailable' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await ensureSchema(db);

    const url = new URL(request.url);
    const date = url.searchParams.get('date');
    const location = url.searchParams.get('location');

    if (!date) {
      return new Response(JSON.stringify({ success: false, error: 'Date is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let query = 'SELECT time_slot, reason FROM blocked_slots WHERE slot_date = ?';
    const binds: any[] = [date];

    if (location) {
      query += ' AND (location = ? OR location = "ALL")';
      binds.push(location);
    }

    const { results } = await db.prepare(query).bind(...binds).all();
    const blocked = (results || []).map((r: any) => ({
      timeSlot: r.time_slot,
      reason: r.reason
    }));

    const isFullDayBlocked = blocked.some((b: any) => b.timeSlot === 'ALL');

    return new Response(JSON.stringify({
      success: true,
      date,
      location: location || 'all',
      isFullDayBlocked,
      blockedSlots: blocked.map((b: any) => b.timeSlot),
      details: blocked
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtime = (locals as any)?.runtime;
    const runtimeEnv = runtime?.env || (globalThis as any).process?.env || {};
    const db: D1Database = runtimeEnv.DB;

    if (!db) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Database unavailable'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await ensureSchema(db);

    const body = await request.json();
    const {
      fullName,
      mobile,
      visitDate,
      visitTime,
      baseTypes,
      branch,
      comments,
      addressLine,
      city,
      pincode,
      bookingType = 'CONSULTATION', // 'CONSULTATION' | 'MAINTENANCE'
      serviceId,
      addons = []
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
        error: 'Please select a preferred consultation or service time.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Branch validation
    const branchName = branch?.trim() || '';
    if (!branchName) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Please select an authorized studio branch or mode.'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Doorstep address validation when Doorstep / At-Home is selected
    const cleanAddress = typeof addressLine === 'string' ? addressLine.trim().slice(0, 300) : '';
    const cleanCity = typeof city === 'string' ? city.trim().slice(0, 100) : '';
    const cleanPincode = typeof pincode === 'string' ? pincode.replace(/\D/g, '').slice(0, 6) : '';

    if (branchName === 'Doorstep / At-Home Kolkata') {
      if (cleanAddress.length < 5 || cleanCity.length < 2 || !/^\d{6}$/.test(cleanPincode)) {
        return new Response(JSON.stringify({
          success: false,
          error: 'Please enter complete address, city, and a valid 6-digit PIN code for doorstep visits.'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Check manual slot block: reject only if slot/day is in blocked_slots
    const blockCheck = await db.prepare(`
      SELECT time_slot, reason FROM blocked_slots 
      WHERE slot_date = ? 
      AND (location = ? OR location = 'ALL')
      AND (time_slot = ? OR time_slot = 'ALL')
      LIMIT 1
    `).bind(visitDate, branchName, visitTime.trim()).first();

    if (blockCheck) {
      const reasonMsg = (blockCheck as any).reason ? ` Reason: ${(blockCheck as any).reason}` : '';
      return new Response(JSON.stringify({
        success: false,
        error: `Sorry, this time slot has been manually closed by studio admin.${reasonMsg} Please pick another time slot or branch.`
      }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Resolve Service Details & Price Estimates
    let selectedServiceName = '';
    let estimatedPriceDisplay = 'Included';
    let validatedAddons: { id: string; name: string; priceDisplay: string }[] = [];

    if (bookingType === 'MAINTENANCE') {
      const matchedTier = serviceId ? MAINTENANCE_TIERS.find(t => t.id === serviceId) : undefined;
      const matchedAddon = !matchedTier && serviceId ? SERVICE_ADDONS.find(a => a.id === serviceId) : undefined;
      const isAddonOnly = serviceId === 'addon-only';

      if (serviceId && !matchedTier && !matchedAddon && !isAddonOnly) {
        return new Response(JSON.stringify({
          success: false,
          error: 'Selected maintenance service or add-on was not found.'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const uniqueAddonIds = Array.from(new Set(Array.isArray(addons) ? addons : [])).filter(
        (id) => !matchedAddon || id !== matchedAddon.id
      );
      const addonObjs = uniqueAddonIds
        .map(id => SERVICE_ADDONS.find(a => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a));

      if (isAddonOnly && addonObjs.length === 0) {
        return new Response(JSON.stringify({
          success: false,
          error: 'Please select a maintenance tier or at least one add-on.'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const primaryTier = !matchedAddon && !isAddonOnly ? (matchedTier || MAINTENANCE_TIERS[1]) : undefined;
      const allAddonsForRecord = matchedAddon ? [matchedAddon, ...addonObjs] : addonObjs;

      validatedAddons = allAddonsForRecord.map(a => ({
        id: a.id,
        name: a.name,
        priceDisplay: a.priceDisplay
      }));

      if (primaryTier) {
        selectedServiceName = primaryTier.name;
      } else if (matchedAddon) {
        selectedServiceName = matchedAddon.name;
      } else {
        selectedServiceName = addonObjs.length === 1 ? addonObjs[0].name : 'A La Carte Hair Care Add-Ons';
      }

      const minTotal = (primaryTier?.minPrice || 0) + allAddonsForRecord.reduce((acc, a) => acc + a.minPrice, 0);
      const maxTotal = (primaryTier?.maxPrice || 0) + allAddonsForRecord.reduce((acc, a) => acc + a.maxPrice, 0);
      estimatedPriceDisplay = minTotal === maxTotal
        ? `₹${minTotal.toLocaleString('en-IN')}`
        : `₹${minTotal.toLocaleString('en-IN')} – ₹${maxTotal.toLocaleString('en-IN')}`;
    } else {
      const matchedConsultation = CONSULTATIONS.find(c => c.id === serviceId) || CONSULTATIONS[0];
      selectedServiceName = matchedConsultation.name;
      estimatedPriceDisplay = matchedConsultation.priceDisplay;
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
        address_line,
        city,
        pincode,
        status,
        booking_type,
        service_id,
        service_name,
        addons_json,
        estimated_price,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(
      appointmentNumber,
      fullName.trim(),
      formattedMobile,
      visitDate,
      visitTime.trim(),
      JSON.stringify(selectedBases),
      branchName,
      (comments || '').trim().slice(0, 1000),
      cleanAddress || null,
      cleanCity || null,
      cleanPincode || null,
      bookingType,
      serviceId || null,
      selectedServiceName,
      JSON.stringify(validatedAddons),
      estimatedPriceDisplay
    ).run();

    if (!insertResult.success) {
      throw new Error('D1 insert query failed');
    }

    // Send Telegram Notification if configured
    const botToken = runtimeEnv.TELEGRAM_BOT_TOKEN;
    const adminChatId = runtimeEnv.ADMIN_TELEGRAM_ID;

    if (botToken && adminChatId) {
      const typeLabel = bookingType === 'MAINTENANCE' ? '🔧 *Patch Maintenance & Repair*' : '✨ *New Consultation & Fitting*';
      const addonText = validatedAddons.length > 0
        ? `\n*Add-ons:* ${validatedAddons.map(a => a.name).join(', ')}`
        : '';
      const baseText = selectedBases.length > 0
        ? `\n*Interested Bases:* ${selectedBases.join(', ')}`
        : '';

      const addressText = cleanAddress
        ? `\n*Doorstep Address:* ${cleanAddress}, ${cleanCity} - ${cleanPincode}`
        : '';

      const telegramMsg = `📅 *NEW APPOINTMENT BOOKED!*\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `*Appt #:* \`${appointmentNumber}\`\n` +
        `*Type:* ${typeLabel}\n` +
        `*Service:* ${selectedServiceName}\n` +
        `*Est. Cost:* ${estimatedPriceDisplay}\n` +
        `*Date:* ${visitDate} at *${visitTime.trim()}*\n` +
        `*Location:* ${branchName}\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `*Customer:* ${fullName.trim()}\n` +
        `*Mobile:* ${formattedMobile}` +
        addressText +
        baseText +
        addonText +
        (comments ? `\n*Notes:*\n${comments.trim().slice(0, 300)}` : '') +
        `\n━━━━━━━━━━━━━━━━━━\n` +
        `👉 [Click to WhatsApp Customer](https://wa.me/91${mobileDigits}?text=${encodeURIComponent(`Hi ${fullName.trim()}, Shamim Hair Wig Studio here regarding your appointment ${appointmentNumber} on ${visitDate} at ${visitTime.trim()} (${branchName}). Looking forward to seeing you!`)}`;

      try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: adminChatId,
            text: telegramMsg,
            parse_mode: 'Markdown',
            disable_web_page_preview: true
          })
        });
      } catch (tErr) {
        console.error('Telegram appointment notification error:', tErr);
      }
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
