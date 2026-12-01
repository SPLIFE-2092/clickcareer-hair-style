import React, { useState, useEffect } from 'react';

const BRANCHES = [
  'Ripon Street',
  'Online Video Consultation (At Home)',
  'Doorstep / At-Home Kolkata'
];

const TIME_SLOTS = [
  '10:30 AM',
  '11:30 AM',
  '12:30 PM',
  '02:00 PM',
  '03:30 PM',
  '05:00 PM',
  '06:30 PM',
  '07:30 PM'
];

export default function AppointmentManager() {
  const [activeTab, setActiveTab] = useState<'bookings' | 'slots'>('bookings');

  // Appointments List State
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loadingAppts, setLoadingAppts] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Status updating state
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Manual Walk-in Modal State
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinMobile, setWalkinMobile] = useState('');
  const [walkinDate, setWalkinDate] = useState(new Date().toISOString().split('T')[0]);
  const [walkinTime, setWalkinTime] = useState('11:30 AM');
  const [walkinBranch, setWalkinBranch] = useState('Ripon Street');
  const [walkinService, setWalkinService] = useState('Regular Monthly Service (₹1,000)');
  const [submittingWalkin, setSubmittingWalkin] = useState(false);

  // Slot Management State
  const [slotDate, setSlotDate] = useState(new Date().toISOString().split('T')[0]);
  const [slotBranch, setSlotBranch] = useState('Ripon Street');
  const [blockedSlots, setBlockedSlots] = useState<any[]>([]);
  const [slotBookingCounts, setSlotBookingCounts] = useState<Record<string, number>>({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [actionSlot, setActionSlot] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState('');

  // Fetch appointments
  const fetchAppointments = async () => {
    setLoadingAppts(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (branchFilter) params.append('branch', branchFilter);
      if (dateFilter) params.append('date', dateFilter);
      if (searchQuery) params.append('q', searchQuery);

      const res = await fetch(`/api/admin/appointments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments || []);
      }
    } catch (e) {
      console.error('Failed to fetch appointments:', e);
    } finally {
      setLoadingAppts(false);
    }
  };

  // Fetch slot status
  const fetchSlotData = async () => {
    if (!slotDate) return;
    setLoadingSlots(true);
    try {
      const res = await fetch(`/api/admin/slots?date=${encodeURIComponent(slotDate)}&branch=${encodeURIComponent(slotBranch)}`);
      if (res.ok) {
        const data = await res.json();
        setBlockedSlots(data.blockedSlots || []);
        setSlotBookingCounts(data.slotBookingCounts || {});
      }
    } catch (e) {
      console.error('Failed to fetch slot details:', e);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'bookings') {
      fetchAppointments();
    } else {
      fetchSlotData();
    }
  }, [activeTab, statusFilter, branchFilter, dateFilter, slotDate, slotBranch]);

  // Update appointment status
  const updateStatus = async (id: number, nextStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: nextStatus })
      });
      if (res.ok) {
        setAppointments(prev =>
          prev.map(a => a.id === id ? { ...a, status: nextStatus } : a)
        );
      }
    } catch (e) {
      alert('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  // Close / Block Slot
  const handleBlockSlot = async (timeSlot: string) => {
    const reason = prompt(`Reason for closing ${timeSlot} on ${slotDate} (${slotBranch}):`, 'Studio slot reserved / high load');
    if (reason === null) return;

    setActionSlot(timeSlot);
    try {
      const res = await fetch('/api/admin/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: slotBranch,
          slot_date: slotDate,
          time_slot: timeSlot,
          reason
        })
      });
      if (res.ok) {
        fetchSlotData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to close slot');
      }
    } catch (e) {
      alert('Network error while closing slot');
    } finally {
      setActionSlot(null);
    }
  };

  // Reopen Slot
  const handleReopenSlot = async (timeSlot: string) => {
    if (!confirm(`Reopen ${timeSlot} for ${slotBranch} on ${slotDate}?`)) return;

    setActionSlot(timeSlot);
    try {
      const res = await fetch('/api/admin/slots', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: slotBranch,
          slot_date: slotDate,
          time_slot: timeSlot
        })
      });
      if (res.ok) {
        fetchSlotData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to reopen slot');
      }
    } catch (e) {
      alert('Network error while reopening slot');
    } finally {
      setActionSlot(null);
    }
  };

  // Close Full Day
  const handleBlockFullDay = async () => {
    const reason = prompt(`Reason for closing entire day (${slotDate}) at ${slotBranch}:`, 'Holiday / Studio Maintenance');
    if (reason === null) return;

    setActionSlot('ALL');
    try {
      const res = await fetch('/api/admin/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: slotBranch,
          slot_date: slotDate,
          time_slot: 'ALL',
          reason
        })
      });
      if (res.ok) {
        fetchSlotData();
      }
    } finally {
      setActionSlot(null);
    }
  };

  // Submit manual walkin
  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWalkin(true);
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: walkinName,
          mobile: walkinMobile,
          visit_date: walkinDate,
          visit_time: walkinTime,
          branch: walkinBranch,
          service_name: walkinService,
          estimated_price: walkinService.includes('₹') ? walkinService.split('(')[1]?.replace(')', '') : '₹1,000',
          comments: 'Direct Studio Walk-in / Phone booking'
        })
      });

      if (res.ok) {
        setShowWalkinModal(false);
        setWalkinName('');
        setWalkinMobile('');
        fetchAppointments();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to create booking');
      }
    } catch {
      alert('Error creating booking');
    } finally {
      setSubmittingWalkin(false);
    }
  };

  const isFullDayClosed = blockedSlots.some(b => b.time_slot === 'ALL');

  return (
    <div className="space-y-6">
      {/* Top Header & Tab Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/20 rounded-xl text-charcoal font-bold">
            📅
          </div>
          <div>
            <h1 className="font-serif font-bold text-xl text-charcoal">Appointments & Slot Control</h1>
            <p className="text-xs text-stone-500">Manage customer bookings, walk-ins, and manual branch slot capacity</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab buttons */}
          <div className="flex bg-stone-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'bookings'
                  ? 'bg-white text-charcoal shadow-sm'
                  : 'text-stone-600 hover:text-charcoal'
              }`}
            >
              Bookings List
            </button>
            <button
              onClick={() => setActiveTab('slots')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'slots'
                  ? 'bg-white text-charcoal shadow-sm'
                  : 'text-stone-600 hover:text-charcoal'
              }`}
            >
              Manual Slot Manager
            </button>
          </div>

          <button
            onClick={() => setShowWalkinModal(true)}
            className="px-3 py-2 bg-charcoal hover:bg-stone-800 text-white text-xs font-semibold rounded-xl transition shadow-sm flex items-center gap-1.5"
          >
            <span>+</span> Walk-in Booking
          </button>
        </div>
      </div>

      {/* TAB 1: BOOKINGS LIST */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-stone-200/80 shadow-sm">
            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase mb-1">Search Customer</label>
              <input
                type="text"
                placeholder="Name, Appt #, or Mobile..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchAppointments()}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase mb-1">Branch</label>
              <select
                value={branchFilter}
                onChange={e => setBranchFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:ring-1 focus:ring-primary"
              >
                <option value="">All Branches & Modes</option>
                {BRANCHES.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase mb-1">Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={e => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:ring-1 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-500 uppercase mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:ring-1 focus:ring-primary"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          </div>

          {/* Bookings Table */}
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-sm overflow-hidden">
            {loadingAppts ? (
              <div className="p-12 text-center text-xs text-stone-400">Loading appointments...</div>
            ) : appointments.length === 0 ? (
              <div className="p-12 text-center text-stone-500 text-xs">
                No appointments found matching your filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-stone-600 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-4">Appt #</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Service & Estimate</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Quick Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {appointments.map((appt) => {
                      const isPending = appt.status === 'PENDING';
                      const isConfirmed = appt.status === 'CONFIRMED';
                      const isCompleted = appt.status === 'COMPLETED';
                      const isCancelled = appt.status === 'CANCELLED';

                      return (
                        <tr key={appt.id} className="hover:bg-stone-50/80 transition">
                          <td className="py-3.5 px-4 font-mono font-bold text-charcoal">
                            {appt.appointment_number}
                            <div className="text-[10px] text-stone-400 font-sans font-normal">
                              {new Date(appt.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-charcoal">{appt.customer_name}</div>
                            <div className="text-[11px] text-stone-500 font-mono flex items-center gap-1.5 mt-0.5">
                              <span>{appt.mobile}</span>
                              <a
                                href={`https://wa.me/91${appt.mobile.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${appt.customer_name}, regarding your appointment ${appt.appointment_number} at Shamim Styles...`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-600 hover:text-emerald-700 font-sans font-semibold text-[10px]"
                              >
                                [WhatsApp]
                              </a>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-charcoal">{appt.visit_date}</div>
                            <div className="text-stone-500 font-medium">{appt.visit_time}</div>
                          </td>

                          <td className="py-3.5 px-4 max-w-xs">
                            <div className="font-semibold text-charcoal truncate">{appt.service_name}</div>
                            <div className="text-emerald-700 font-mono font-bold">{appt.estimated_price}</div>
                            {appt.addons && appt.addons.length > 0 && (
                              <div className="text-[10px] text-stone-400 mt-0.5">
                                + {appt.addons.map((a: any) => a.name).join(', ')}
                              </div>
                            )}
                            {appt.comments && (
                              <div className="text-[10px] text-stone-500 italic mt-0.5 line-clamp-1">
                                "{appt.comments}"
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-medium text-stone-700">{appt.branch}</span>
                            {appt.address_line && (
                              <div className="text-[10px] text-stone-500 mt-0.5 max-w-[200px]">
                                {appt.address_line}{appt.city ? `, ${appt.city}` : ''}{appt.pincode ? ` - ${appt.pincode}` : ''}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              isConfirmed
                                ? 'bg-emerald-100 text-emerald-800'
                                : isPending
                                ? 'bg-amber-100 text-amber-800'
                                : isCompleted
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-stone-100 text-stone-500 line-through'
                            }`}>
                              {appt.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right space-x-1.5">
                            {isPending && (
                              <button
                                disabled={updatingId === appt.id}
                                onClick={() => updateStatus(appt.id, 'CONFIRMED')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition"
                              >
                                Confirm
                              </button>
                            )}
                            {isConfirmed && (
                              <button
                                disabled={updatingId === appt.id}
                                onClick={() => updateStatus(appt.id, 'COMPLETED')}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-semibold transition"
                              >
                                Complete
                              </button>
                            )}
                            {!isCancelled && !isCompleted && (
                              <button
                                disabled={updatingId === appt.id}
                                onClick={() => updateStatus(appt.id, 'CANCELLED')}
                                className="px-2 py-1 bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-600 rounded text-[11px] font-medium transition"
                              >
                                Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MANUAL SLOT MANAGER */}
      {activeTab === 'slots' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-5 rounded-2xl border border-stone-200/80 shadow-sm">
            <div>
              <label className="block text-xs font-bold text-stone-500 uppercase mb-1.5">Pick Branch</label>
              <select
                value={slotBranch}
                onChange={e => setSlotBranch(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs border border-stone-200 rounded-xl focus:ring-1 focus:ring-primary font-medium"
              >
                {BRANCHES.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-500 uppercase mb-1.5">Pick Date</label>
              <input
                type="date"
                value={slotDate}
                onChange={e => setSlotDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs border border-stone-200 rounded-xl focus:ring-1 focus:ring-primary font-medium"
              />
            </div>

            <div className="flex items-end">
              {isFullDayClosed ? (
                <button
                  disabled={actionSlot === 'ALL'}
                  onClick={() => handleReopenSlot('ALL')}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                >
                  ✓ Reopen Entire Day ({slotDate})
                </button>
              ) : (
                <button
                  disabled={actionSlot === 'ALL'}
                  onClick={handleBlockFullDay}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                >
                  ✕ Close Entire Day (Holiday / Reserved)
                </button>
              )}
            </div>
          </div>

          {/* Time Slot Grid */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-serif font-bold text-base text-charcoal">
                  Time Slots for {slotBranch} on {slotDate}
                </h3>
                <p className="text-xs text-stone-500">
                  Multiple customers can book each slot until you manually close it.
                </p>
              </div>
              {loadingSlots && <span className="text-xs text-stone-400">Refreshing slots...</span>}
            </div>

            {isFullDayClosed ? (
              <div className="p-8 text-center bg-rose-50 border border-rose-200 rounded-2xl">
                <div className="text-2xl mb-1">🛑</div>
                <div className="font-bold text-rose-800 text-sm">Full Day Closed by Admin</div>
                <div className="text-xs text-rose-600 mt-1">
                  Reason: {blockedSlots.find(b => b.time_slot === 'ALL')?.reason || 'Full day reservation'}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {TIME_SLOTS.map(slot => {
                  const blocked = blockedSlots.find(b => b.time_slot === slot);
                  const isClosed = !!blocked;
                  const count = slotBookingCounts[slot] || 0;

                  return (
                    <div
                      key={slot}
                      className={`p-4 rounded-xl border flex flex-col justify-between transition ${
                        isClosed
                          ? 'bg-rose-50/50 border-rose-200'
                          : count > 0
                          ? 'bg-amber-50/40 border-amber-200'
                          : 'bg-stone-50/50 border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sm text-charcoal">{slot}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isClosed
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {isClosed ? 'Closed' : 'Open'}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs">
                          <span className="text-stone-500">Active Bookings:</span>
                          <span className="font-bold text-charcoal bg-white px-2 py-0.5 rounded border border-stone-200">
                            {count} {count === 1 ? 'customer' : 'customers'}
                          </span>
                        </div>

                        {isClosed && blocked?.reason && (
                          <div className="mt-2 text-[10px] text-rose-600 italic">
                            Reason: {blocked.reason}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-200/60">
                        {isClosed ? (
                          <button
                            disabled={actionSlot === slot}
                            onClick={() => handleReopenSlot(slot)}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
                          >
                            Reopen Slot
                          </button>
                        ) : (
                          <button
                            disabled={actionSlot === slot}
                            onClick={() => handleBlockSlot(slot)}
                            className="w-full py-1.5 bg-stone-200 hover:bg-rose-100 text-stone-700 hover:text-rose-700 text-xs font-semibold rounded-lg transition"
                          >
                            Close Slot
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WALK-IN MODAL */}
      {showWalkinModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-serif font-bold text-base text-charcoal">Create Walk-In / Phone Booking</h3>
              <button
                onClick={() => setShowWalkinModal(false)}
                className="text-stone-400 hover:text-charcoal text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateWalkin} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Customer Full Name *</label>
                <input
                  type="text"
                  required
                  value={walkinName}
                  onChange={e => setWalkinName(e.target.value)}
                  placeholder="e.g. Imran Khan"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={walkinMobile}
                  onChange={e => setWalkinMobile(e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3 py-2 border rounded-lg font-mono focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={walkinDate}
                    onChange={e => setWalkinDate(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Time Slot *</label>
                  <select
                    value={walkinTime}
                    onChange={e => setWalkinTime(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {TIME_SLOTS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Branch / Location *</label>
                <select
                  value={walkinBranch}
                  onChange={e => setWalkinBranch(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {BRANCHES.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Service / Package</label>
                <select
                  value={walkinService}
                  onChange={e => setWalkinService(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="Basic / Express Re-Fix (₹800)">1. Basic / Express Re-Fix (₹800)</option>
                  <option value="Regular Monthly Service (₹1,000)">2. Regular Monthly Service (₹1,000)</option>
                  <option value="Deep Clean & Scalp Detox (₹1,500)">3. Deep Clean & Scalp Detox (₹1,500)</option>
                  <option value="Re-Sewing & Base Reinforcement (₹2,000)">4. Re-Sewing & Base Reinforcement (₹2,000)</option>
                  <option value="Hair Color & Restoration Makeover (₹2,500)">5. Hair Color & Restoration Makeover (₹2,500)</option>
                  <option value="Hair Addition / Venting Repair (₹3,500)">6. Hair Addition / Venting Repair (₹3,500)</option>
                  <option value="In-Studio Fitting & Trial">In-Studio Fitting & Trial</option>
                </select>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowWalkinModal(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingWalkin}
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-charcoal font-bold rounded-lg shadow-sm"
                >
                  {submittingWalkin ? 'Saving...' : 'Confirm Walk-In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
