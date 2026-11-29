import React, { useState, useEffect } from 'react';
import { useCartStore } from '../lib/cartStore';
import { User, MapPin, Check, MessageSquare, AlertCircle, ShoppingBag, ShieldCheck } from 'lucide-react';
import AuthForms from './account/AuthForms';

interface SavedAddress {
  id: number;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: number;
}

export default function CheckoutForm() {
  const { items, subtotal, discountAmount, total, couponCode, applyCoupon, removeCoupon, clearCart } = useCartStore();

  // Authentication State
  const [customer, setCustomer] = useState<any>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [confirmOverWhatsapp, setConfirmOverWhatsapp] = useState(false);
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('India');
  const [pincode, setPincode] = useState('');
  const [saveToAccount, setSaveToAccount] = useState(false);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; error?: boolean } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check customer session and load addresses on mount
  useEffect(() => {
    fetch('/api/customer/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated && data.customer) {
          setCustomer(data.customer);
          setName(data.customer.name || '');
          setEmail(data.customer.email || '');
          if (data.customer.phone) setPhone(data.customer.phone);

          // Fetch saved addresses
          fetch('/api/customer/addresses')
            .then(res => res.json())
            .then(addrData => {
              if (addrData.success && Array.isArray(addrData.addresses) && addrData.addresses.length > 0) {
                setSavedAddresses(addrData.addresses);
                const defaultAddr = addrData.addresses.find((a: SavedAddress) => a.is_default === 1) || addrData.addresses[0];
                selectAddress(defaultAddr);
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const selectAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setName(addr.recipient_name);
    setPhone(addr.phone);
    setAddressLine(addr.address_line1 + (addr.address_line2 ? `, ${addr.address_line2}` : ''));
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
    setConfirmOverWhatsapp(false);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const code = couponInput.trim().toUpperCase();

    if (code === 'SHAMIM10') {
      const sub = subtotal();
      if (sub < 1999) {
        setCouponMsg({ text: 'Minimum cart value ₹1,999 required for SHAMIM10', error: true });
        return;
      }
      const disc = Math.round(sub * 0.10);
      applyCoupon('SHAMIM10', disc);
      setCouponMsg({ text: `Coupon SHAMIM10 applied! You saved ₹${disc.toLocaleString('en-IN')}`, error: false });
    } else if (code === 'FLAT500') {
      const sub = subtotal();
      if (sub < 4999) {
        setCouponMsg({ text: 'Minimum cart value ₹4,999 required for FLAT500', error: true });
        return;
      }
      applyCoupon('FLAT500', 500);
      setCouponMsg({ text: 'Coupon FLAT500 applied! You saved ₹500', error: false });
    } else {
      setCouponMsg({ text: 'Invalid coupon code', error: true });
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!name.trim()) return setError('Please enter your full name.');
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) return setError('Please enter a valid 10-digit WhatsApp mobile number.');
    if (items.length === 0) return setError('Your cart is empty.');

    // If not confirming over WhatsApp, ensure address details
    if (!confirmOverWhatsapp) {
      if (!addressLine.trim() || !city.trim() || !pincode.trim()) {
        return setError('Please enter your complete address, or check "Confirm delivery address over WhatsApp" below.');
      }
    }

    setLoading(true);

    try {
      const payload = {
        customer_name: name.trim(),
        phone: cleanPhone.slice(-10),
        email: email.trim() || undefined,
        shipping_address: confirmOverWhatsapp ? {
          address: 'Delivery address to be confirmed via WhatsApp',
          city: city.trim() || 'India',
          state: state.trim() || 'India',
          pincode: pincode.trim() || ''
        } : {
          address: addressLine.trim(),
          city: city.trim(),
          state: state.trim() || 'India',
          pincode: pincode.trim()
        },
        items: items.map(i => ({
          id: i.id,
          slug: i.slug,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          attributes: i.selectedAttributes
        })),
        coupon_code: couponCode || undefined,
        save_address_to_account: Boolean(saveToAccount && customer && !confirmOverWhatsapp)
      };

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to place order. Please try again.');
      }

      // Order created successfully
      clearCart();
      window.location.href = `/order-confirmed/${data.order_number}?token=${data.invoice_token}`;
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center max-w-lg mx-auto border border-stone-200 space-y-4">
        <h3 className="font-serif text-2xl font-bold text-charcoal">Your Bag is Empty</h3>
        <p className="text-sm text-stone-500">Add a hair patch, wig or accessories to proceed to checkout.</p>
        <a href="/products" className="inline-block px-6 py-3 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-lg text-sm transition">
          Browse Catalog
        </a>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Customer Info & Shipping Form */}
      <div className="lg:col-span-7 bg-white rounded-2xl p-6 lg:p-8 border border-stone-200 shadow-sm space-y-6">
        {/* Account Status / Sign In Prompt */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              {customer ? 'Logged In Checkout' : 'Express Checkout'}
            </span>
            <h2 className="font-serif text-2xl font-bold text-charcoal">Delivery & Contact Details</h2>
          </div>

          {customer ? (
            <div className="flex items-center space-x-2 text-xs text-stone-600 bg-stone-100 px-3 py-1.5 rounded-xl">
              <User className="w-3.5 h-3.5 text-primary" />
              <span className="font-semibold">{customer.name}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="text-xs text-primary font-bold hover:underline flex items-center space-x-1"
            >
              <span>Have an account? Sign in &rarr;</span>
            </button>
          )}
        </div>

        {/* Saved Addresses Selector (for authenticated customers) */}
        {customer && savedAddresses.length > 0 && (
          <div className="space-y-3 p-4 bg-stone-50 rounded-2xl border border-stone-200">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span>Select from Saved Addresses:</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedAddresses.map(addr => (
                <div
                  key={addr.id}
                  onClick={() => selectAddress(addr)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition relative ${
                    selectedAddressId === addr.id
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif font-bold text-xs text-charcoal">{addr.recipient_name}</span>
                    {selectedAddressId === addr.id && <Check className="w-3.5 h-3.5 text-primary font-bold" />}
                  </div>
                  <p className="text-[11px] text-stone-600 mt-1 line-clamp-2">
                    {addr.address_line1}, {addr.city} ({addr.pincode})
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedAddressId(null);
                setAddressLine('');
                setCity('');
                setPincode('');
              }}
              className="text-[11px] text-stone-500 hover:text-charcoal font-semibold underline block"
            >
              + Enter a new address instead
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmitOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Shamim Khan"
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">
                WhatsApp Phone Number * <span className="text-stone-400 font-normal">(for payment & tracking)</span>
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-stone-200 bg-stone-100 text-stone-500 text-xs sm:text-sm">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  maxLength={10}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-r-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">
              Email Address <span className="text-stone-400 font-normal">(for invoice receipt)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
            />
          </div>

          {/* Quick Option: Confirm Delivery Address Over WhatsApp */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="whatsapp_address_toggle"
                checked={confirmOverWhatsapp}
                onChange={e => setConfirmOverWhatsapp(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="whatsapp_address_toggle" className="text-xs font-bold text-emerald-900 select-none cursor-pointer">
                Confirm complete delivery address on WhatsApp
              </label>
            </div>
            <p className="text-[11px] text-emerald-700 pl-6 leading-relaxed">
              Place your order request now without typing address details. Master Stylist Shamim will contact you on WhatsApp to confirm your exact delivery address and share UPI payment instructions.
            </p>
          </div>

          {/* Detailed Address Fields (optional if confirming on WhatsApp) */}
          {!confirmOverWhatsapp && (
            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Flat / House / Street Address *
                </label>
                <input
                  type="text"
                  required={!confirmOverWhatsapp}
                  value={addressLine}
                  onChange={e => setAddressLine(e.target.value)}
                  placeholder="House / Flat No., Apartment / Building, Street"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">City *</label>
                  <input
                    type="text"
                    required={!confirmOverWhatsapp}
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">State *</label>
                  <input
                    type="text"
                    required={!confirmOverWhatsapp}
                    value={state}
                    onChange={e => setState(e.target.value)}
                    placeholder="State"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required={!confirmOverWhatsapp}
                    value={pincode}
                    onChange={e => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digits"
                    maxLength={6}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-mono text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
              </div>

              {customer && !selectedAddressId && (
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="checkbox"
                    id="save_addr_box"
                    checked={saveToAccount}
                    onChange={e => setSaveToAccount(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary"
                  />
                  <label htmlFor="save_addr_box" className="text-xs font-medium text-charcoal select-none cursor-pointer">
                    Save this address to my account for future orders
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Payment Notice Banner */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1 text-left">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs">
              <MessageSquare className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Manual Verified UPI Payment (No Gateway Charges)</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              No online payment is charged now. After placing your order, Master Stylist Shamim will contact you directly on WhatsApp to verify your specifications and send our official verified UPI payment QR code.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-sm shadow-md transition disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            <span>{loading ? 'Submitting Order...' : `Confirm Order Request • ₹${total().toLocaleString('en-IN')}`}</span>
          </button>
        </form>
      </div>

      {/* Right: Order Summary & Coupon */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-2xl p-6 lg:p-8 border border-stone-200 shadow-sm space-y-6">
          <h3 className="font-serif text-lg font-bold text-charcoal border-b border-stone-200 pb-4">
            Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
          </h3>

          {/* Item List */}
          <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
            {items.map((i, idx) => (
              <div key={idx} className="flex items-start justify-between text-xs py-2 border-b border-stone-100 last:border-0">
                <div className="space-y-1 max-w-[200px]">
                  <h4 className="font-semibold text-charcoal leading-snug">{i.name}</h4>
                  {i.selectedAttributes && Object.keys(i.selectedAttributes).length > 0 && (
                    <div className="text-[10px] text-stone-500 font-mono">
                      {Object.entries(i.selectedAttributes).map(([k, v]) => `${k}: ${v}`).join(' | ')}
                    </div>
                  )}
                  <div className="text-[11px] text-stone-400">Qty: {i.quantity}</div>
                </div>
                <div className="font-bold text-charcoal">
                  ₹{(i.price * i.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* Coupon Input */}
          <div className="pt-2 border-t border-stone-200 space-y-2">
            <span className="text-xs font-semibold text-charcoal block">Have a Coupon Code?</span>
            <form onSubmit={handleApplyCoupon} className="flex space-x-2">
              <input
                type="text"
                placeholder="e.g. SHAMIM10"
                value={couponInput}
                onChange={e => setCouponInput(e.target.value.toUpperCase())}
                className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs uppercase font-mono tracking-wider text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-charcoal hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition"
              >
                Apply
              </button>
            </form>

            {couponMsg && (
              <p className={`text-xs ${couponMsg.error ? 'text-red-600' : 'text-emerald-600'}`}>
                {couponMsg.text}
              </p>
            )}

            {couponCode && (
              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 text-emerald-800 text-xs">
                <span>Code <strong>{couponCode}</strong> applied</span>
                <button type="button" onClick={removeCoupon} className="text-red-500 hover:text-red-700 font-bold ml-2">
                  Remove
                </button>
              </div>
            )}
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2 pt-4 border-t border-stone-200 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="font-semibold text-charcoal">₹{subtotal().toLocaleString('en-IN')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Discount ({couponCode})</span>
                <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Delivery Charges</span>
              <span className="text-emerald-600 font-bold">FREE (Insured Discreet)</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-charcoal pt-3 border-t border-stone-200">
              <span>Total Payable</span>
              <span className="font-serif text-lg text-charcoal">₹{total().toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Modal (if user wants to log in or register during checkout) */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-md w-full">
            <button
              type="button"
              onClick={() => setShowAuthModal(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-charcoal text-white flex items-center justify-center font-bold text-sm shadow hover:bg-stone-800 z-10"
            >
              &times;
            </button>
            <AuthForms
              returnTo="/checkout"
              allowGuest={true}
              onContinueGuest={() => setShowAuthModal(false)}
              onSuccess={(cust) => {
                setCustomer(cust);
                setName(cust.name || '');
                setEmail(cust.email || '');
                if (cust.phone) setPhone(cust.phone);
                setShowAuthModal(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
