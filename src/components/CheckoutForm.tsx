import React, { useState } from 'react';
import { useCartStore } from '../lib/cartStore';

export default function CheckoutForm() {
  const { items, subtotal, discountAmount, total, couponCode, applyCoupon, removeCoupon, clearCart } = useCartStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ text: string; error?: boolean } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    if (cleanPhone.length < 10) return setError('Please enter a valid 10-digit WhatsApp phone number.');
    if (!addressLine.trim() || !city.trim() || !pincode.trim()) return setError('Please enter your complete delivery address.');
    if (items.length === 0) return setError('Your cart is empty.');

    setLoading(true);

    try {
      const payload = {
        customer_name: name.trim(),
        phone: cleanPhone.slice(-10),
        email: email.trim() || undefined,
        shipping_address: {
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
        coupon_code: couponCode || undefined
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
        <div className="border-b border-stone-200 pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Guest Express Checkout</span>
          <h2 className="font-serif text-2xl font-bold text-charcoal mt-1">Delivery Details</h2>
          <p className="text-xs text-stone-500 mt-0.5">No password or login required. Confirmation directly on WhatsApp.</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            ⚠️ {error}
          </div>
        )}

        <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">WhatsApp Phone Number *</label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-stone-300 bg-stone-100 text-stone-600 text-xs font-semibold">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  maxLength={10}
                  className="w-full px-3.5 py-2.5 rounded-r-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <span className="text-[10px] text-stone-500">We send your dispatch tracking & UPI payment link here.</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Email Address (Optional for Invoice)</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="rahul@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Street Address, Flat / House No. *</label>
            <input
              type="text"
              required
              value={addressLine}
              onChange={e => setAddressLine(e.target.value)}
              placeholder="House 42, Green Park Avenue, Near Metro Station"
              className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="New Delhi"
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={e => setState(e.target.value)}
                placeholder="Delhi"
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">PIN Code *</label>
              <input
                type="text"
                required
                value={pincode}
                onChange={e => setPincode(e.target.value)}
                placeholder="110016"
                maxLength={6}
                className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* Payment Method Option */}
          <div className="pt-4 border-t border-stone-200">
            <label className="block text-xs font-semibold text-charcoal mb-2">Payment Method</label>
            <div className="p-4 rounded-xl border-2 border-primary bg-primary/5 flex items-start space-x-3">
              <input
                type="radio"
                name="payment_method"
                checked
                readOnly
                className="mt-1 accent-primary"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-charcoal">Instant UPI & WhatsApp QR (Zero Gateway Fee)</span>
                  <span className="text-[10px] bg-primary text-charcoal font-bold px-2 py-0.5 rounded">₹0 Fee</span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  Pay via any UPI app (Google Pay, PhonePe, Paytm, BHIM) upon order placement with our official verified business account.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Right: Order Summary & Coupon */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal border-b border-stone-200 pb-3">
            Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
          </h3>

          <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
            {items.map((item, idx) => (
              <div key={idx} className="flex space-x-3 text-xs border-b border-stone-100 pb-2">
                <img src={item.image} alt={item.name} className="w-12 h-12 object-cover rounded border" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-charcoal truncate">{item.name}</div>
                  <div className="text-stone-500 text-[11px]">
                    Qty: {item.quantity} {item.selectedAttributes.size ? `• ${item.selectedAttributes.size}` : ''}
                  </div>
                  <div className="font-bold text-charcoal mt-0.5">₹{(item.price * item.quantity).toLocaleString('en-IN')}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Coupon Code Input */}
          <div className="pt-2">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Coupon (e.g. SHAMIM10)"
                value={couponInput}
                onChange={e => setCouponInput(e.target.value)}
                className="flex-1 px-3 py-2 border border-stone-300 rounded-lg text-xs uppercase font-medium focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-charcoal hover:bg-charcoal-dark text-white rounded-lg text-xs font-bold transition"
              >
                Apply
              </button>
            </form>
            {couponMsg && (
              <div className={`text-xs mt-1.5 font-medium ${couponMsg.error ? 'text-red-600' : 'text-emerald-700'}`}>
                {couponMsg.text}
              </div>
            )}
            {couponCode && (
              <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 p-2 rounded border border-emerald-200 mt-2">
                <span>Applied: <strong>{couponCode}</strong></span>
                <button type="button" onClick={removeCoupon} className="text-xs text-red-600 underline font-medium">Remove</button>
              </div>
            )}
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2 pt-3 border-t border-stone-200 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Subtotal</span>
              <span>₹{subtotal().toLocaleString('en-IN')}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Coupon Discount</span>
                <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>Express Insured Shipping</span>
              <span className="text-emerald-700 font-bold">FREE</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>GST (18% Inclusive)</span>
              <span className="text-stone-500">Included</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-charcoal pt-2 border-t border-stone-200">
              <span>Total Payable</span>
              <span className="text-primary font-serif">₹{total().toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            form="checkout-form"
            disabled={loading}
            className={`w-full py-4 px-6 rounded-xl font-bold text-sm shadow-md transition duration-200 flex items-center justify-center space-x-2 ${
              loading
                ? 'bg-stone-400 text-stone-200 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-hover text-charcoal shadow-lg'
            }`}
          >
            {loading ? (
              <span>Placing Order Request...</span>
            ) : (
              <>
                <span>Place Order • ₹{total().toLocaleString('en-IN')}</span>
                <span>→</span>
              </>
            )}
          </button>

          <div className="text-center text-[11px] text-stone-500 space-y-1">
            <p>🛡️ Dispatched in discreet luxury tamper-proof packaging.</p>
            <p>Direct tracking details sent to your WhatsApp immediately upon confirmation.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
