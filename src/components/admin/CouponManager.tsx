import React, { useState, useEffect } from 'react';

interface Coupon {
  id: number;
  code: string;
  discount_type: 'PERCENT' | 'FLAT';
  discount_value: number;
  min_cart_inr: number;
  max_discount_inr: number | null;
  valid_until: string | null;
  is_active: number;
}

export default function CouponManager() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minCartInr, setMinCartInr] = useState<number>(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCoupons = () => {
    setLoading(true);
    fetch('/api/admin/coupons')
      .then(res => res.json())
      .then(data => {
        if (data.coupons) setCoupons(data.coupons);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const toggleCoupon = async (coupon: Coupon) => {
    const nextActive = coupon.is_active === 1 ? 0 : 1;
    setCoupons(prev => prev.map(c => c.id === coupon.id ? { ...c, is_active: nextActive } : c));

    try {
      await fetch('/api/admin/coupons', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: coupon.id, is_active: nextActive })
      });
    } catch {
      fetchCoupons();
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setCreating(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          discount_type: discountType,
          discount_value: Number(discountValue),
          min_cart_inr: Number(minCartInr)
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCode('');
        fetchCoupons();
      } else {
        setError(data.error || 'Failed to create coupon');
      }
    } catch (err: any) {
      setError(err.message || 'Creation error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create Coupon Form */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
        <h3 className="font-serif font-bold text-sm text-charcoal mb-4">Create Promotion / Discount Coupon</h3>
        {error && (
          <div className="p-3 mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
            {error}
          </div>
        )}
        <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Coupon Code</label>
            <input
              type="text"
              required
              placeholder="e.g. SHAMIM10"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs font-mono uppercase focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Discount Type</label>
            <select
              value={discountType}
              onChange={e => setDiscountType(e.target.value as any)}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs bg-white text-stone-700 focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FLAT">Flat INR (₹)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Value ({discountType === 'PERCENT' ? '%' : '₹'})
            </label>
            <input
              type="number"
              required
              value={discountValue}
              onChange={e => setDiscountValue(Number(e.target.value))}
              className="w-full px-3 py-2 border border-stone-300 rounded-xl text-xs focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold text-xs rounded-xl shadow transition"
            >
              {creating ? 'Saving...' : '+ Create Coupon'}
            </button>
          </div>
        </form>
      </div>

      {/* Coupons List Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-stone-400">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="py-20 text-center text-xs text-stone-500">No active coupons configured.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider font-semibold border-b border-stone-200">
                <tr>
                  <th className="p-4">Code</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Discount</th>
                  <th className="p-4">Min Order</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Toggle Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {coupons.map(coupon => (
                  <tr key={coupon.id} className="hover:bg-stone-50/80 transition">
                    <td className="p-4 font-mono font-bold text-charcoal">{coupon.code}</td>
                    <td className="p-4 capitalize text-stone-600">{coupon.discount_type.toLowerCase()}</td>
                    <td className="p-4 font-bold text-charcoal">
                      {coupon.discount_type === 'PERCENT' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
                    </td>
                    <td className="p-4 text-stone-600">₹{coupon.min_cart_inr.toLocaleString('en-IN')}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        coupon.is_active === 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'
                      }`}>
                        {coupon.is_active === 1 ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => toggleCoupon(coupon)}
                        className={`px-3 py-1 rounded-lg font-semibold text-[11px] transition ${
                          coupon.is_active === 1
                            ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        {coupon.is_active === 1 ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
