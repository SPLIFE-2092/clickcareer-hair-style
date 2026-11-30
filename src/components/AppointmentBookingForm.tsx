import React, { useState } from 'react';

const BASE_TYPES = [
  'French Lace',
  'Monofilament',
  'Monofilament Mesh',
  'Polyurethane (PIJ)',
  'Silk Base',
  'Swiss Lace',
  'Thin Skin',
  'Wig'
];

const CONSULTATION_MODES = [
  { id: 'online', name: 'Online Video Consultation (At Home)', desc: 'Private 1-on-1 video call & guided measurements from your home', icon: '📹' },
  { id: 'studio', name: 'In-Studio Visit (Kolkata)', desc: 'In-person consultation & scalp inspection at our branches', icon: '🏬' }
];

const BRANCHES = [
  'Ripon Street',
  'Eliot Road',
  'Park Street'
];

const TIME_OPTIONS = [
  '10:30 AM',
  '11:30 AM',
  '12:30 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
  '06:30 PM',
  '07:30 PM'
];

export default function AppointmentBookingForm() {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [consultationMode, setConsultationMode] = useState<'online' | 'studio'>('online');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('06:30 PM');
  const [selectedBases, setSelectedBases] = useState<string[]>([]);
  const [branch, setBranch] = useState('Ripon Street');
  const [comments, setComments] = useState('');
  const [diagnosticsSummary, setDiagnosticsSummary] = useState<{
    pattern?: string;
    base?: string;
    size?: string;
    density?: string;
    budget?: string;
  } | null>(null);
  
  // Read query params from URL (e.g. from Patch Finder)
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paramBase = params.get('base');
      const paramSize = params.get('size');
      const paramDensity = params.get('density');
      const paramPattern = params.get('pattern');
      const paramBudget = params.get('budget');

      if (paramBase) {
        // Map to valid base type if matching
        const matchedBase = BASE_TYPES.find(b => b.toLowerCase().includes(paramBase.toLowerCase()));
        if (matchedBase) {
          setSelectedBases([matchedBase]);
        } else if (paramBase === 'Lace') {
          setSelectedBases(['French Lace']);
        } else if (paramBase === 'Skin') {
          setSelectedBases(['Thin Skin']);
        }
      }

      if (paramSize || paramDensity || paramPattern || paramBase || paramBudget) {
        setDiagnosticsSummary({
          pattern: paramPattern || undefined,
          base: paramBase || undefined,
          size: paramSize || undefined,
          density: paramDensity || undefined,
          budget: paramBudget || undefined
        });

        // Format as clean, human-readable separate horizontal lines
        const readableLines = [
          "My Diagnostic Preferences:",
          paramPattern ? `• Hair Loss Pattern: ${paramPattern}` : null,
          paramBase ? `• Recommended Base: ${paramBase}` : null,
          paramSize ? `• Suggested Size: ${paramSize}` : null,
          paramDensity ? `• Hair Density: ${paramDensity}` : null,
          paramBudget ? `• Preferred Budget: ${paramBudget}` : null
        ].filter(Boolean).join('\n');

        setComments(readableLines);
      }
    }
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    appointmentNumber: string;
    message: string;
  } | null>(null);

  const toggleBaseType = (type: string) => {
    setSelectedBases(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type) 
        : [...prev, type]
    );
  };

  const selectedDestination = consultationMode === 'online' 
    ? 'Online Video Consultation (At Home)'
    : branch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    const cleanMobile = mobile.replace(/[\s\-\+]/g, '');
    const digitsOnly = cleanMobile.startsWith('91') && cleanMobile.length === 12
      ? cleanMobile.slice(2)
      : cleanMobile;

    if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      setError('Please provide a valid 10-digit Indian mobile number (e.g. 9876543210).');
      return;
    }

    if (!visitDate) {
      setError('Please select your preferred consultation date.');
      return;
    }

    if (!visitTime) {
      setError('Please select your preferred consultation time.');
      return;
    }

    if (consultationMode === 'studio' && !branch) {
      setError('Please select a studio branch.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          mobile: digitsOnly,
          visitDate,
          visitTime,
          baseTypes: selectedBases,
          branch: selectedDestination,
          comments
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit appointment request.');
      }

      setSuccessData({
        appointmentNumber: data.appointmentNumber,
        message: data.message
      });

    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Min Date: Today's date formatted as YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];

  if (successData) {
    return (
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-stone-200 shadow-xl max-w-xl mx-auto text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl font-bold shadow-inner">
          ✓
        </div>
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D4A04E]">
            Request Received
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal">
            Thank You, {fullName.split(' ')[0]}!
          </h2>
          <p className="text-stone-600 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
            {successData.message}
          </p>
        </div>

        <div className="bg-stone-50 rounded-2xl p-4 sm:p-5 border border-stone-200/80 text-left text-xs space-y-2">
          <div className="flex justify-between border-b border-stone-200/60 pb-2">
            <span className="text-stone-500 font-medium">Request Reference:</span>
            <span className="font-mono font-bold text-charcoal">{successData.appointmentNumber}</span>
          </div>
          <div className="flex justify-between border-b border-stone-200/60 pb-2">
            <span className="text-stone-500 font-medium">Scheduled Date & Consultation Time:</span>
            <span className="font-semibold text-charcoal">{visitDate} at {visitTime}</span>
          </div>
          <div className="flex justify-between border-b border-stone-200/60 pb-2">
            <span className="text-stone-500 font-medium">Consultation Type:</span>
            <span className="font-semibold text-charcoal">
              {consultationMode === 'online' ? '📹 Online Video Consultation (At Home)' : `🏬 In-Studio (${branch} Branch)`}
            </span>
          </div>
          <div className="flex justify-between pt-1">
            <span className="text-stone-500 font-medium">Current Status:</span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
              PENDING VERIFICATION
            </span>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href="/"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-stone-300 text-xs font-bold text-charcoal hover:bg-stone-50 transition"
          >
            Back to Home
          </a>
          <a
            href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hello Shamim Styles, I just requested a consultation (${successData.appointmentNumber}) for ${visitDate} at ${visitTime} (${selectedDestination}).`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#c12828] text-xs font-bold text-white hover:bg-[#a01f1f] transition shadow-md"
          >
            Confirm on WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 lg:p-9 border border-stone-200 shadow-xl max-w-xl mx-auto space-y-5">
      
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-center gap-2">
          <span className="font-bold">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Consultation Mode Selection (Online vs In-Studio) */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-2">
          Consultation Format <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CONSULTATION_MODES.map((mode) => {
            const isSelected = consultationMode === mode.id;
            return (
              <button
                type="button"
                key={mode.id}
                onClick={() => setConsultationMode(mode.id as 'online' | 'studio')}
                className={`p-3.5 rounded-2xl text-left border transition relative flex items-start gap-3 ${
                  isSelected
                    ? 'border-[#D4A04E] bg-stone-900 text-white shadow-md ring-2 ring-[#D4A04E]/50'
                    : 'border-stone-200 bg-stone-50/70 text-charcoal hover:border-stone-300'
                }`}
              >
                <span className="text-2xl mt-0.5">{mode.icon}</span>
                <div className="flex-1">
                  <div className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                    {mode.id === 'online' ? 'Online Video Consultation' : 'In-Studio Visit'}
                  </div>
                  <div className={`text-[11px] leading-tight mt-1 ${isSelected ? 'text-stone-300' : 'text-stone-500'}`}>
                    {mode.desc}
                  </div>
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-[#D4A04E] mt-1.5 shrink-0 animate-pulse"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 1: Full Name & Mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
            Full name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            className="w-full h-12 px-4 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
            Mobile Number <span className="text-red-500">*</span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-semibold text-stone-500">
              +91
            </span>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="98765 43210"
              className="w-full h-12 pl-12 pr-4 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition"
            />
          </div>
        </div>
      </div>

      {/* Row 2: Consultation Time & Optional Studio Branch */}
      <div className={`grid grid-cols-1 ${consultationMode === 'studio' ? 'sm:grid-cols-2' : ''} gap-4`}>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
            Consultation Time <span className="text-red-500">*</span>
          </label>
          <select
            value={visitTime}
            onChange={(e) => setVisitTime(e.target.value)}
            className="w-full h-12 px-4 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition bg-white"
          >
            {TIME_OPTIONS.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </div>

        {consultationMode === 'studio' && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Select Studio Branch <span className="text-red-500">*</span>
            </label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition bg-white"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b} Studio (Kolkata)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Row 3: Consultation Date */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
          {consultationMode === 'online' ? 'Preferred Video Call Date' : 'Preferred Visit Date'} <span className="text-red-500">*</span>
        </label>
        <input
          type="date"
          required
          min={today}
          value={visitDate}
          onChange={(e) => setVisitDate(e.target.value)}
          className="w-full h-12 px-4 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition bg-white"
        />
      </div>

      {/* Hair System / Base Type Multi-select */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-charcoal">
            Hair System / Base Type of Interest
          </label>
          <span className="text-[10px] text-stone-500 font-medium">Select all that apply</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BASE_TYPES.map((bType) => {
            const isSelected = selectedBases.includes(bType);
            return (
              <button
                type="button"
                key={bType}
                onClick={() => toggleBaseType(bType)}
                className={`h-11 px-2.5 rounded-xl text-xs font-semibold text-center transition border flex items-center justify-center truncate ${
                  isSelected
                    ? 'bg-charcoal text-white border-charcoal shadow-xs ring-1 ring-charcoal'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                }`}
              >
                <span className="truncate">{bType}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Diagnostics Summary Card (Shown when coming from Patch Finder) */}
      {diagnosticsSummary && (
        <div className="bg-amber-50/70 border border-[#D4A04E]/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#D4A04E]/20 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-base">✨</span>
              <span className="font-bold text-xs uppercase tracking-wider text-charcoal">
                Your Diagnostic Choices
              </span>
            </div>
            <span className="text-[10px] font-bold text-[#b47a18] bg-[#D4A04E]/15 px-2 py-0.5 rounded-full">
              Pre-filled from Quiz
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-charcoal">
            {diagnosticsSummary.pattern && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between py-1 border-b border-stone-200/50">
                <span className="text-stone-500 font-medium">Hair Loss Pattern:</span>
                <span className="font-semibold text-charcoal">{diagnosticsSummary.pattern}</span>
              </div>
            )}
            {diagnosticsSummary.base && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between py-1 border-b border-stone-200/50">
                <span className="text-stone-500 font-medium">Recommended Base:</span>
                <span className="font-bold text-[#b47a18]">{diagnosticsSummary.base} Construction</span>
              </div>
            )}
            {diagnosticsSummary.size && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between py-1 border-b border-stone-200/50">
                <span className="text-stone-500 font-medium">Suggested Size:</span>
                <span className="font-semibold text-charcoal">{diagnosticsSummary.size}</span>
              </div>
            )}
            {diagnosticsSummary.density && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between py-1 border-b border-stone-200/50">
                <span className="text-stone-500 font-medium">Desired Density:</span>
                <span className="font-semibold text-charcoal">{diagnosticsSummary.density}</span>
              </div>
            )}
            {diagnosticsSummary.budget && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between py-1">
                <span className="text-stone-500 font-medium">Preferred Budget:</span>
                <span className="font-bold text-emerald-700">{diagnosticsSummary.budget}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Additional Comments */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
          Notes & Diagnostic Details
        </label>
        <textarea
          rows={5}
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          placeholder={
            consultationMode === 'online'
              ? "Tell us about your hair goals, hairline preferences, or preferred video platform (WhatsApp / Google Meet)..."
              : "Mention specific hair thinning area, scalp sensitivity, or questions for Hair Stylish Shamim..."
          }
          className="w-full p-3.5 rounded-xl border border-stone-200 text-xs font-medium text-charcoal focus:ring-2 focus:ring-[#D4A04E]/50 focus:border-[#D4A04E] outline-none transition leading-relaxed"
        ></textarea>
      </div>

      {/* Notice Banner */}
      <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 text-[11px] text-stone-500 leading-relaxed">
        <strong>{consultationMode === 'online' ? 'Online Consultation Note:' : 'Studio Note:'}</strong>{' '}
        {consultationMode === 'online'
          ? 'Submitting this form reserves your preferred online slot. Master Stylist Shamim will connect with you via WhatsApp or phone call with video consultation link and measuring guidance.'
          : 'Submitting this form requests your preferred studio slot. Our Hair Stylish will reach out via call or WhatsApp to confirm time and stylist availability.'}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-[#c12828] hover:bg-[#a01f1f] disabled:opacity-60 text-white font-['Unbounded',sans-serif] font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            <span>Recording Request...</span>
          </>
        ) : (
          <span>{consultationMode === 'online' ? 'Request Online Consultation' : 'Request Studio Appointment'}</span>
        )}
      </button>

    </form>
  );
}
