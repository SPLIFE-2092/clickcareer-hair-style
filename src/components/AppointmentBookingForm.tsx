import React, { useState, useEffect, useRef } from 'react';
import {
  CONSULTATIONS,
  MAINTENANCE_TIERS,
  SERVICE_ADDONS
} from '../data/services';

export interface AppointmentBookingFormProps {
  initialBookingType?: 'CONSULTATION' | 'MAINTENANCE';
  initialMode?: 'studio' | 'online' | 'doorstep';
  initialServiceId?: string;
  initialAddons?: string[];
  showTypeSwitcher?: boolean;
}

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
  { id: 'studio', name: 'In-Studio Visit (Kolkata)', iconClass: 'bi-shop' },
  { id: 'online', name: 'Online Video Consultation', iconClass: 'bi-camera-video' },
  { id: 'doorstep', name: 'Doorstep / Home Visit', iconClass: 'bi-car-front' }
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

export default function AppointmentBookingForm({
  initialBookingType = 'CONSULTATION',
  initialMode = 'studio',
  initialServiceId,
  initialAddons = [],
  showTypeSwitcher = true,
}: AppointmentBookingFormProps) {
  const isInitialAddon = Boolean(initialServiceId && initialServiceId.startsWith('addon-'));
  const resolvedInitialServiceId = isInitialAddon
    ? 'addon-only'
    : initialServiceId ||
      (initialBookingType === 'MAINTENANCE'
        ? 'maint-tier-2'
        : initialMode === 'online'
        ? 'consult-online'
        : initialMode === 'doorstep'
        ? 'consult-doorstep'
        : 'consult-studio');
  const resolvedInitialAddons = isInitialAddon && initialServiceId
    ? Array.from(new Set([initialServiceId, ...initialAddons]))
    : initialAddons;

  // Booking Type: 'CONSULTATION' vs 'MAINTENANCE'
  const [bookingType, setBookingType] = useState<'CONSULTATION' | 'MAINTENANCE'>(initialBookingType);

  // Selected Services
  const [selectedServiceId, setSelectedServiceId] = useState<string>(resolvedInitialServiceId);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(resolvedInitialAddons);

  // Customer Contact & Schedule
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [consultationMode, setConsultationMode] = useState<'studio' | 'online' | 'doorstep'>(initialMode);
  const branch = 'Ripon Street';
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('11:30 AM');
  const [selectedBases, setSelectedBases] = useState<string[]>([]);
  const [comments, setComments] = useState('');

  // Slot Availability from API
  const [blockedSlots, setBlockedSlots] = useState<string[]>([]);
  const [isFullDayBlocked, setIsFullDayBlocked] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState(false);

  // Submission state
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    appointmentNumber: string;
    message: string;
    serviceLabel: string;
    locationLabel: string;
    estimateLabel: string;
  } | null>(null);

  // Set default visit date to tomorrow in YYYY-MM-DD
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    setVisitDate(dateStr);
  }, []);

  // Sync Consultation Mode to default service ID
  useEffect(() => {
    if (bookingType === 'CONSULTATION') {
      if (consultationMode === 'online') {
        setSelectedServiceId('consult-online');
      } else if (consultationMode === 'doorstep') {
        setSelectedServiceId('consult-doorstep');
      } else {
        setSelectedServiceId('consult-studio');
      }
    } else {
      if (!selectedServiceId.startsWith('maint-') && selectedServiceId !== 'addon-only') {
        setSelectedServiceId('maint-tier-2'); // Default to Regular Monthly Service
      }
    }
  }, [bookingType, consultationMode]);

  // Read URL query params (from patch finder or service links)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      const paramType = params.get('type');
      const paramTier = params.get('tier');
      const paramMode = params.get('mode');
      const paramAddon = params.get('addon');
      const paramBase = params.get('base');

      if (paramMode === 'online' || paramMode === 'studio' || paramMode === 'doorstep') {
        setConsultationMode(paramMode);
      }

      if (paramType === 'maintenance' || hash === '#maintenance') {
        setBookingType('MAINTENANCE');
        if (paramTier) {
          setSelectedServiceId(paramTier);
        } else if (paramAddon) {
          setSelectedServiceId('addon-only');
        }
        if (paramAddon) {
          setSelectedAddons(prev => (prev.includes(paramAddon) ? prev : [...prev, paramAddon]));
        }
      }

      if (paramBase) {
        const matched = BASE_TYPES.find(b => b.toLowerCase().includes(paramBase.toLowerCase()));
        if (matched) setSelectedBases([matched]);
      }
    }
  }, []);

  const activeLocation = bookingType === 'MAINTENANCE'
    ? branch
    : consultationMode === 'online'
    ? 'Online Video Consultation (At Home)'
    : consultationMode === 'doorstep'
    ? 'Doorstep / At-Home Kolkata'
    : branch;

  // Fetch blocked slots whenever date or location changes
  useEffect(() => {
    if (!visitDate) return;

    let cancelled = false;
    setLoadingSlots(true);
    setSlotError(false);
    fetch(`/api/appointments?date=${encodeURIComponent(visitDate)}&location=${encodeURIComponent(activeLocation)}`)
      .then(res => {
        if (!res.ok) throw new Error('Slot check failed');
        return res.json();
      })
      .then((data: any) => {
        if (cancelled) return;
        if (data && data.success) {
          const blocked: string[] = data.blockedSlots || [];
          setBlockedSlots(blocked);
          setIsFullDayBlocked(!!data.isFullDayBlocked);
          if (!data.isFullDayBlocked && blocked.includes(visitTime)) {
            const firstOpen = TIME_OPTIONS.find(t => !blocked.includes(t));
            if (firstOpen) setVisitTime(firstOpen);
          }
        } else {
          setBlockedSlots([]);
          setIsFullDayBlocked(false);
          setSlotError(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setBlockedSlots([]);
        setIsFullDayBlocked(false);
        setSlotError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [visitDate, activeLocation]);

  // Price estimate calculation
  const isAddonOnly = bookingType === 'MAINTENANCE' && selectedServiceId === 'addon-only';
  const currentTier = isAddonOnly
    ? null
    : MAINTENANCE_TIERS.find(t => t.id === selectedServiceId) || MAINTENANCE_TIERS[1];
  const activeConsultation = CONSULTATIONS.find(c => c.id === selectedServiceId) || CONSULTATIONS[0];
  const selectedAddonObjs = SERVICE_ADDONS.filter(a => selectedAddons.includes(a.id));

  const totalMinPrice = bookingType === 'MAINTENANCE'
    ? (currentTier?.minPrice || 0) + selectedAddonObjs.reduce((acc, item) => acc + item.minPrice, 0)
    : 0;

  const totalMaxPrice = bookingType === 'MAINTENANCE'
    ? (currentTier?.maxPrice || 0) + selectedAddonObjs.reduce((acc, item) => acc + item.maxPrice, 0)
    : 0;

  const estimatedPriceText = bookingType === 'MAINTENANCE'
    ? (totalMinPrice === 0
        ? 'Select an add-on or tier'
        : totalMinPrice === totalMaxPrice
        ? `₹${totalMinPrice.toLocaleString('en-IN')}`
        : `₹${totalMinPrice.toLocaleString('en-IN')} – ₹${totalMaxPrice.toLocaleString('en-IN')}`)
    : activeConsultation.priceDisplay;

  const activeServiceLabel = bookingType === 'MAINTENANCE'
    ? currentTier
      ? currentTier.name
      : selectedAddonObjs.length === 1
      ? selectedAddonObjs[0].name
      : 'A La Carte Hair Care Add-Ons'
    : activeConsultation.name;

  const toggleAddon = (addonId: string) => {
    setSelectedAddons(prev =>
      prev.includes(addonId) ? prev.filter(id => id !== addonId) : [...prev, addonId]
    );
  };

  const toggleBaseType = (base: string) => {
    setSelectedBases(prev =>
      prev.includes(base) ? prev.filter(b => b !== base) : [...prev, base]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);

    if (bookingType === 'MAINTENANCE' && isAddonOnly && selectedAddons.length === 0) {
      setError('Please select a maintenance tier or at least one hair care add-on.');
      return;
    }

    if (bookingType === 'CONSULTATION' && consultationMode === 'doorstep') {
      if (addressLine.trim().length < 5 || city.trim().length < 2 || !/^\d{6}$/.test(pincode)) {
        setError('Please enter your complete address, city, and a valid 6-digit PIN code for doorstep delivery/visit.');
        return;
      }
    }

    if (blockedSlots.includes(visitTime) || isFullDayBlocked) {
      setError('The selected time slot is closed. Please choose another available slot.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          mobile,
          visitDate,
          visitTime,
          baseTypes: selectedBases,
          branch: activeLocation,
          comments,
          addressLine: bookingType === 'CONSULTATION' && consultationMode === 'doorstep' ? addressLine : undefined,
          city: bookingType === 'CONSULTATION' && consultationMode === 'doorstep' ? city : undefined,
          pincode: bookingType === 'CONSULTATION' && consultationMode === 'doorstep' ? pincode : undefined,
          bookingType,
          serviceId: selectedServiceId,
          addons: selectedAddons
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit booking');
      }

      setSuccessData({
        appointmentNumber: data.appointmentNumber,
        message: data.message,
        serviceLabel: activeServiceLabel,
        locationLabel:
          bookingType === 'CONSULTATION' && consultationMode === 'online'
            ? 'Online Video Call'
            : bookingType === 'CONSULTATION' && consultationMode === 'doorstep'
            ? `Doorstep (${city.trim()} - ${pincode})`
            : branch,
        estimateLabel: estimatedPriceText,
      });
    } catch (err: any) {
      setError(err.message || 'Network error while booking. Please try again or confirm directly on WhatsApp.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-10 shadow-sm max-w-xl mx-auto text-center">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-5 text-2xl font-bold shadow-inner">
          ✓
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal">
          Appointment Scheduled!
        </h2>
        <div className="mt-3 inline-block bg-primary/10 text-charcoal font-mono font-bold px-4 py-1.5 rounded-full text-sm border border-primary/20">
          Booking #{successData.appointmentNumber}
        </div>

        <div className="mt-6 bg-stone-50 rounded-xl p-5 text-left text-sm text-stone-700 space-y-2 border border-stone-200/60">
          <div className="flex justify-between border-b border-stone-200/60 pb-2 gap-4">
            <span className="text-stone-500 shrink-0">Service:</span>
            <span className="font-semibold text-charcoal text-right">{successData.serviceLabel}</span>
          </div>
          {selectedAddonObjs.length > 0 && currentTier && (
            <div className="flex justify-between border-b border-stone-200/60 pb-2 gap-4">
              <span className="text-stone-500 shrink-0">Add-Ons:</span>
              <span className="font-medium text-charcoal text-right">
                {selectedAddonObjs.map(a => a.name).join(', ')}
              </span>
            </div>
          )}
          <div className="flex justify-between border-b border-stone-200/60 pb-2 gap-4">
            <span className="text-stone-500 shrink-0">Date & Slot:</span>
            <span className="font-semibold text-charcoal text-right">{visitDate} at {visitTime}</span>
          </div>
          <div className={`flex justify-between gap-4 ${bookingType === 'MAINTENANCE' || addressLine ? 'border-b border-stone-200/60 pb-2' : 'pt-1'}`}>
            <span className="text-stone-500 shrink-0">Location:</span>
            <span className="font-semibold text-charcoal text-right">{successData.locationLabel}</span>
          </div>
          {bookingType === 'CONSULTATION' && consultationMode === 'doorstep' && addressLine && (
            <div className="flex justify-between border-b border-stone-200/60 pb-2 gap-4">
              <span className="text-stone-500 shrink-0">Address:</span>
              <span className="font-medium text-charcoal text-right">{addressLine}, {city} - {pincode}</span>
            </div>
          )}
          {bookingType === 'MAINTENANCE' && (
            <div className="flex justify-between pt-1 gap-4">
              <span className="text-stone-500 shrink-0">Estimate:</span>
              <span className="font-bold text-emerald-700">{successData.estimateLabel}</span>
            </div>
          )}
        </div>

        <p className="mt-6 text-xs sm:text-sm text-stone-600 leading-relaxed">
          {successData.message}
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hi Shamim Styles, I just booked appointment #${successData.appointmentNumber} on ${visitDate} at ${visitTime}. Please confirm my slot.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl text-sm transition shadow-sm"
          >
            <i className="bi bi-whatsapp" aria-hidden="true"></i> Message on WhatsApp (+91 79038 17049)
          </a>
          <button
            onClick={() => {
              setSuccessData(null);
              setError(null);
            }}
            className="px-6 py-3 bg-stone-100 hover:bg-stone-200 text-charcoal font-medium rounded-xl text-sm transition"
          >
            Book Another Visit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Tab Switcher: Consultation vs Maintenance */}
      {showTypeSwitcher && (
        <div className="grid grid-cols-2 p-1.5 bg-stone-200/80 rounded-2xl mb-6 shadow-inner">
          <button
            type="button"
            onClick={() => setBookingType('CONSULTATION')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 ${
              bookingType === 'CONSULTATION'
                ? 'bg-white text-charcoal shadow-sm'
                : 'text-stone-600 hover:text-charcoal'
            }`}
          >
            <span>New Consultation &amp; Fitting</span>
          </button>

          <button
            type="button"
            onClick={() => setBookingType('MAINTENANCE')}
            className={`py-3 px-4 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 ${
              bookingType === 'MAINTENANCE'
                ? 'bg-white text-charcoal shadow-sm'
                : 'text-stone-600 hover:text-charcoal'
            }`}
          >
            <span>Patch Maintenance &amp; Repair</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-stone-200/80 rounded-2xl p-5 sm:p-8 shadow-sm space-y-6">
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs sm:text-sm space-y-2">
            <div>{error}</div>
            <div>
              Need immediate help?{' '}
              <a
                href="https://wa.me/917903817049"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline text-rose-900"
              >
                WhatsApp +91 79038 17049
              </a>
            </div>
          </div>
        )}

        {/* STEP 1: SERVICE SELECTION */}
        {bookingType === 'CONSULTATION' ? (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
              1. Choose Consultation Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CONSULTATION_MODES.map((mode) => (
                <div
                  key={mode.id}
                  onClick={() => setConsultationMode(mode.id as any)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition text-left flex flex-col justify-between ${
                    consultationMode === mode.id
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-stone-200 hover:border-stone-300 bg-white'
                  }`}
                >
                  <div>
                    <div className="mb-1.5">
                      <i className={`bi ${mode.iconClass} text-xl text-[#8A6218]`} aria-hidden="true"></i>
                    </div>
                    <div className="font-bold text-sm text-charcoal">{mode.name}</div>
                  </div>
                  {consultationMode === mode.id && (
                    <div className="mt-3 pt-2 border-t border-stone-100 flex items-center justify-end text-xs">
                      <span className="text-[#8A6218] font-bold">✓ Selected</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* If Doorstep / Home Visit, capture Address, City, PIN Code */}
            {consultationMode === 'doorstep' && (
              <div className="mt-4 p-4 bg-stone-50 rounded-xl border border-stone-200/60 space-y-3">
                <div className="text-xs font-semibold text-stone-700">
                  Doorstep Visit / Delivery Address *
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Complete Address (House / Flat, Street, Landmark) *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="e.g. 14/B Ripon Street, Flat 4A"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-charcoal bg-white focus:ring-2 focus:ring-primary focus:border-transparent transition"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Kolkata"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-charcoal bg-white focus:ring-2 focus:ring-primary focus:border-transparent transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit PIN"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm font-mono text-charcoal bg-white focus:ring-2 focus:ring-primary focus:border-transparent transition"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* MAINTENANCE TIERS & ADD-ONS */
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                  1. Select Fixing & Maintenance Service Tier
                </label>
                <span className="text-xs font-mono font-bold text-charcoal bg-stone-100 px-2 py-1 rounded-md">
                  Est: {estimatedPriceText}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {MAINTENANCE_TIERS.map((tier) => {
                  const isSelected = selectedServiceId === tier.id;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedServiceId(tier.id)}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="mb-1.5">
                          <span className="font-bold text-sm text-charcoal">{tier.name}</span>
                        </div>
                        {tier.description && (
                          <div className="text-xs text-stone-600 mb-2 leading-relaxed">{tier.description}</div>
                        )}
                        
                        {/* Features included */}
                        <ul className="space-y-1 mb-3">
                          {tier.includedFeatures.slice(0, 3).map((feat, i) => (
                            <li key={i} className="text-[11px] text-stone-500 flex items-center gap-1.5">
                              <span className="text-emerald-600 font-bold">✓</span> {feat}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                        <span className="font-bold text-charcoal font-mono text-sm">{tier.priceDisplay}</span>
                        <span className={`font-semibold text-xs ${isSelected ? 'text-[#8A6218] font-bold' : 'text-stone-400'}`}>
                          {isSelected ? '✓ Selected' : 'Select'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Standalone Add-On Only option */}
              <button
                type="button"
                onClick={() => setSelectedServiceId('addon-only')}
                className={`mt-3 w-full p-3.5 rounded-xl border-2 text-left transition flex items-center justify-between text-xs ${
                  isAddonOnly
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div>
                  <div className="font-bold text-charcoal">A La Carte Add-On Only (No Full Maintenance Tier)</div>
                  <div className="text-[11px] text-stone-500">Pick only quick fixes below (e.g., Front Hairline Touch-Up ₹300 – ₹400)</div>
                </div>
                <span className={`font-semibold shrink-0 ml-3 ${isAddonOnly ? 'text-[#8A6218] font-bold' : 'text-stone-400'}`}>
                  {isAddonOnly ? '✓ Selected' : 'Select'}
                </span>
              </button>
            </div>

            {/* Optional A La Carte Add-ons */}
            <div className="pt-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Optional A La Carte Add-Ons
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SERVICE_ADDONS.map((addon) => {
                  const isChecked = selectedAddons.includes(addon.id);
                  return (
                    <div
                      key={addon.id}
                      onClick={() => toggleAddon(addon.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between text-xs ${
                        isChecked
                          ? 'border-emerald-600 bg-emerald-50/50 text-charcoal'
                          : 'border-stone-200 hover:border-stone-300 text-stone-700 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-4 h-4 text-emerald-600 rounded border-stone-300 focus:ring-emerald-500"
                        />
                        <div>
                          <div className="font-semibold text-charcoal">{addon.name}</div>
                          <div className="text-[11px] text-stone-500">{addon.description}</div>
                        </div>
                      </div>
                      <div className="font-mono font-bold text-stone-800 text-right ml-2 shrink-0">
                        {addon.priceDisplay}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DATE & TIME PICKER WITH LIVE SLOT STATUS */}
        <div className="pt-2 border-t border-stone-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
            2. Preferred Date & Time Slot
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Select Date:
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-charcoal focus:ring-2 focus:ring-primary focus:border-transparent transition bg-stone-50/50"
              />
              {loadingSlots && (
                <div className="text-[11px] text-stone-400 mt-1">Checking slot availability...</div>
              )}
              {slotError && !loadingSlots && (
                <div className="text-[11px] text-amber-700 mt-1">
                  Live slot check unavailable — you can still submit or WhatsApp +91 79038 17049.
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Select Available Slot:
              </label>
              
              {isFullDayBlocked ? (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                  This entire date is marked closed/reserved for this studio branch. Please choose another date or branch.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_OPTIONS.map((slot) => {
                    const isClosed = blockedSlots.includes(slot);
                    const isSelected = visitTime === slot && !isClosed;

                    return (
                      <button
                        type="button"
                        key={slot}
                        disabled={isClosed}
                        onClick={() => setVisitTime(slot)}
                        className={`py-2 px-2.5 rounded-lg text-xs font-medium border text-center transition relative ${
                          isClosed
                            ? 'bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed line-through'
                            : isSelected
                            ? 'bg-charcoal text-white border-charcoal font-semibold shadow-sm'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                        }`}
                      >
                        {slot}
                        {isClosed && (
                          <span className="block text-[9px] no-underline font-normal text-rose-600">Closed</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* STEP 3: BASE TYPE INTEREST (OPTIONAL) */}
        {bookingType === 'CONSULTATION' && (
          <div className="pt-2 border-t border-stone-100">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              3. Hair Patch Base Constructions You'd Like to Inspect (Optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {BASE_TYPES.map(base => {
                const isSelected = selectedBases.includes(base);
                return (
                  <button
                    type="button"
                    key={base}
                    onClick={() => toggleBaseType(base)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      isSelected
                        ? 'bg-charcoal text-white border-charcoal font-semibold'
                        : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '} {base}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 4: CONTACT INFORMATION */}
        <div className="pt-2 border-t border-stone-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
            {bookingType === 'CONSULTATION' ? '4.' : '3.'} Customer Details & Confirmation
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-charcoal focus:ring-2 focus:ring-primary focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                WhatsApp / Mobile Number *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-stone-400 text-sm font-medium">+91</span>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="9876543210"
                  maxLength={10}
                  className="w-full pl-12 pr-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-charcoal focus:ring-2 focus:ring-primary focus:border-transparent transition font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Special Requests / Current Patch Issues (Optional)
            </label>
            <textarea
              rows={2}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Tell us about your hair loss stage, tape preferences, or patch brand..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs sm:text-sm text-charcoal focus:ring-2 focus:ring-primary focus:border-transparent transition"
            />
          </div>
        </div>

        {/* TOTAL BAR & SUBMIT BUTTON */}
        <div className={`pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center gap-4 ${bookingType === 'MAINTENANCE' ? 'justify-between' : 'justify-end'}`}>
          {bookingType === 'MAINTENANCE' && (
            <div>
              <div className="text-xs text-stone-500 uppercase font-semibold">Total Estimated Price</div>
              <div className="text-xl font-bold font-serif text-charcoal">
                {estimatedPriceText}
              </div>
              <div className="text-[11px] text-stone-500">Pay directly at studio after service</div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || isFullDayBlocked}
            className="w-full sm:w-auto px-8 py-3.5 bg-primary hover:bg-primary-dark text-charcoal font-bold text-sm rounded-xl transition shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-charcoal" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <span>Confirming Booking...</span>
              </>
            ) : (
              <span>Confirm Appointment Request →</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
