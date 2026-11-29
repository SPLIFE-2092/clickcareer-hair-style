import { useState, useEffect } from 'react';

interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  phone?: string;
  email?: string | null;
  shipping_address: string;
  shipping_address_json?: string;
  total_inr: number;
  subtotal_inr: number;
  discount_inr: number;
  status: string;
  payment_status: 'AWAITING_PAYMENT' | 'PAID' | 'CANCELLED';
  fulfillment_status: 'NEW' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED';
  address_status?: 'PENDING_CONFIRMATION' | 'CONFIRMED';
  admin_notes?: string | null;
  payment_verified_at?: string | null;
  payment_method: string;
  items_json: string;
  courier_name?: string | null;
  awb_number?: string | null;
  tracking_number?: string | null;
  created_at: string;
}

export default function OrderManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  // Edit states for selected order
  const [courierInput, setCourierInput] = useState('');
  const [awbInput, setAwbInput] = useState('');
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [editAddressInput, setEditAddressInput] = useState('');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchOrders = () => {
    setLoading(true);
    setActionError('');
    const params = new URLSearchParams();
    if (statusFilter) params.append('status', statusFilter);

    fetch(`/api/admin/orders?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (data.orders) setOrders(data.orders);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  useEffect(() => {
    if (selectedOrder) {
      setCourierInput(selectedOrder.courier_name || '');
      setAwbInput(selectedOrder.awb_number || selectedOrder.tracking_number || '');
      setAdminNotesInput(selectedOrder.admin_notes || '');
      setEditAddressInput(selectedOrder.shipping_address || '');
      setIsEditingAddress(false);
      setActionError('');
      setActionSuccess('');
      setCopied(false);
    }
  }, [selectedOrder]);

  const updateOrder = async (orderId: number, patchPayload: Record<string, any>) => {
    setActionError('');
    setActionSuccess('');
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, ...patchPayload })
      });
      const data = await res.json();
      if (res.ok) {
        setActionSuccess('Order updated successfully!');
        setOrders(prev => prev.map(o => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            ...patchPayload,
            payment_status: data.payment_status || o.payment_status,
            fulfillment_status: data.fulfillment_status || o.fulfillment_status,
            status: (data.payment_status === 'CANCELLED' ? 'cancelled' :
              data.fulfillment_status === 'DELIVERED' ? 'delivered' :
              data.fulfillment_status === 'SHIPPED' ? 'dispatched' :
              data.fulfillment_status === 'CONFIRMED' ? 'confirmed' : 'pending')
          };
        }));
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => {
            if (!prev) return null;
            return {
              ...prev,
              ...patchPayload,
              payment_status: data.payment_status || prev.payment_status,
              fulfillment_status: data.fulfillment_status || prev.fulfillment_status,
              status: (data.payment_status === 'CANCELLED' ? 'cancelled' :
                data.fulfillment_status === 'DELIVERED' ? 'delivered' :
                data.fulfillment_status === 'SHIPPED' ? 'dispatched' :
                data.fulfillment_status === 'CONFIRMED' ? 'confirmed' : 'pending')
            };
          });
        }
      } else {
        setActionError(data.error || 'Failed to update order');
      }
    } catch (err: any) {
      setActionError(err.message || 'Network error updating order');
    }
  };

  const copyOrderDetails = () => {
    if (!selectedOrder) return;
    const phone = (selectedOrder.phone || selectedOrder.customer_phone || '').replace(/\D/g, '').slice(-10);
    const text = `Order: ${selectedOrder.order_number}\nCustomer: ${selectedOrder.customer_name}\nPhone: +91 ${phone}\nAddress: ${selectedOrder.shipping_address}\nAmount: ₹${selectedOrder.total_inr.toLocaleString('en-IN')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Status:</label>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 border border-stone-300 rounded-xl text-xs bg-white text-stone-700"
          >
            <option value="">All Orders</option>
            <option value="pending">Fulfillment: New</option>
            <option value="confirmed">Fulfillment: Confirmed</option>
            <option value="dispatched">Fulfillment: Shipped</option>
            <option value="delivered">Fulfillment: Delivered</option>
            <option value="paid">Payment: Paid</option>
            <option value="cancelled">Status: Cancelled</option>
          </select>
        </div>

        <button
          onClick={fetchOrders}
          className="text-xs font-bold text-primary hover:underline"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-xs text-stone-400">Loading customer orders...</div>
        ) : orders.length === 0 ? (
          <div className="py-20 text-center text-xs text-stone-500">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-500 uppercase tracking-wider font-semibold border-b border-stone-200">
                <tr>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Address Status</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Fulfillment</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-stone-50/80 transition">
                    <td className="p-4 font-mono font-bold text-charcoal">{order.order_number}</td>
                    <td className="p-4 text-stone-800 font-medium">{order.customer_name}</td>
                    <td className="p-4 text-stone-600 font-mono">+91 {order.phone || order.customer_phone}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                        order.address_status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {order.address_status === 'CONFIRMED' ? 'Confirmed' : 'Pending WhatsApp'}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-charcoal">₹{order.total_inr.toLocaleString('en-IN')}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        order.payment_status === 'PAID' ? 'bg-emerald-100 text-emerald-800' :
                        order.payment_status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {order.payment_status || 'AWAITING_PAYMENT'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        order.fulfillment_status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800' :
                        order.fulfillment_status === 'SHIPPED' ? 'bg-blue-100 text-blue-800' :
                        order.fulfillment_status === 'CONFIRMED' ? 'bg-indigo-100 text-indigo-800' :
                        'bg-stone-100 text-stone-700'
                      }`}>
                        {order.fulfillment_status || 'NEW'}
                      </span>
                    </td>
                    <td className="p-4 text-stone-500">{new Date(order.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="px-3 py-1 bg-stone-100 hover:bg-stone-200 text-charcoal rounded-lg font-semibold text-[11px] transition"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-serif font-bold text-base text-charcoal">Order #{selectedOrder.order_number}</h3>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedOrder.address_status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedOrder.address_status === 'CONFIRMED' ? 'Address Confirmed' : 'Address Pending WhatsApp'}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">Placed on {new Date(selectedOrder.created_at).toLocaleString('en-IN')}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-stone-400 hover:text-stone-700 p-2 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {actionError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-medium">
                  ⚠️ {actionError}
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-medium">
                  ✓ {actionSuccess}
                </div>
              )}

              {/* Status Summary Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Payment Status</div>
                  <div className={`mt-1 font-bold text-sm ${
                    selectedOrder.payment_status === 'PAID' ? 'text-emerald-700' :
                    selectedOrder.payment_status === 'CANCELLED' ? 'text-rose-700' : 'text-amber-700'
                  }`}>
                    {selectedOrder.payment_status}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">Method: {selectedOrder.payment_method}</div>
                  {selectedOrder.payment_verified_at && (
                    <div className="text-[10px] text-emerald-600 font-mono mt-1">Verified: {selectedOrder.payment_verified_at}</div>
                  )}
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Fulfillment Status</div>
                  <div className={`mt-1 font-bold text-sm ${
                    selectedOrder.fulfillment_status === 'DELIVERED' ? 'text-emerald-700' :
                    selectedOrder.fulfillment_status === 'SHIPPED' ? 'text-blue-700' :
                    selectedOrder.fulfillment_status === 'CONFIRMED' ? 'text-indigo-700' : 'text-stone-700'
                  }`}>
                    {selectedOrder.fulfillment_status}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    {selectedOrder.awb_number ? `AWB: ${selectedOrder.awb_number} (${selectedOrder.courier_name || 'Courier'})` : 'No tracking assigned'}
                  </div>
                </div>
              </div>

              {/* Customer Info & WhatsApp Link */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-stone-400">Customer Contact</div>
                    <div className="font-bold text-charcoal text-sm">{selectedOrder.customer_name}</div>
                    <div className="text-stone-600 font-mono">+91 {selectedOrder.phone || selectedOrder.customer_phone}</div>
                    {selectedOrder.email && <div className="text-stone-500 text-[11px]">{selectedOrder.email}</div>}
                  </div>

                  <div className="flex flex-col sm:flex-row items-end sm:items-center space-y-2 sm:space-y-0 sm:space-x-2">
                    <button
                      onClick={copyOrderDetails}
                      className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-lg text-xs font-semibold shadow-sm"
                    >
                      {copied ? '✓ Copied' : 'Copy Details'}
                    </button>

                    <a
                      href={`https://wa.me/91${(selectedOrder.phone || selectedOrder.customer_phone || '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(
                        `Hi ${selectedOrder.customer_name}, Master Stylist Shamim from Shamim Hair Wig Expert regarding your Order ${selectedOrder.order_number} (₹${selectedOrder.total_inr.toLocaleString('en-IN')}). Please confirm your delivery address and let me know if you would like UPI payment details.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm flex items-center space-x-1"
                    >
                      <span>💬 Chat on WhatsApp</span>
                    </a>
                  </div>
                </div>

                {/* Delivery Address Review / Confirmation */}
                <div className="pt-3 border-t border-stone-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase font-bold text-stone-400">Delivery Address</span>
                    <button
                      type="button"
                      onClick={() => setIsEditingAddress(!isEditingAddress)}
                      className="text-primary hover:underline font-bold text-[11px]"
                    >
                      {isEditingAddress ? 'Cancel' : 'Edit / Confirm Address'}
                    </button>
                  </div>

                  {isEditingAddress ? (
                    <div className="space-y-2 mt-2">
                      <textarea
                        rows={3}
                        value={editAddressInput}
                        onChange={e => setEditAddressInput(e.target.value)}
                        placeholder="Enter verified address from WhatsApp..."
                        className="w-full p-2.5 bg-white border border-stone-300 rounded-xl text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                      <div className="flex space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateOrder(selectedOrder.id, {
                              shipping_address: editAddressInput,
                              address_status: 'CONFIRMED'
                            });
                            setIsEditingAddress(false);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
                        >
                          Save & Mark Address Confirmed
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 bg-white rounded-xl border border-stone-200 text-stone-700">
                      {selectedOrder.shipping_address || 'Pending confirmation via WhatsApp'}
                    </div>
                  )}
                </div>
              </div>

              {/* Items Breakdown */}
              <div>
                <div className="font-bold text-charcoal mb-2 uppercase tracking-wider text-[11px]">Purchased Items</div>
                <div className="border border-stone-200 rounded-xl divide-y divide-stone-200">
                  {(() => {
                    let items = [];
                    try {
                      items = JSON.parse(selectedOrder.items_json || '[]');
                    } catch {
                      items = [];
                    }
                    return items.map((it: any, i: number) => (
                      <div key={i} className="p-3 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-charcoal">{it.name || it.title}</div>
                          <div className="text-[11px] text-stone-500">Qty: {it.quantity || 1} {it.attributes ? Object.entries(it.attributes).map(([k, v]) => `• ${k}: ${v}`).join(' ') : ''}</div>
                        </div>
                        <div className="font-bold text-charcoal">₹{(it.price || it.sale_price || 0).toLocaleString('en-IN')}</div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Internal Admin Notes */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
                <span className="font-bold text-charcoal uppercase tracking-wider text-[11px] block">Internal Administrative Notes</span>
                <textarea
                  rows={2}
                  value={adminNotesInput}
                  onChange={e => setAdminNotesInput(e.target.value)}
                  placeholder="Record customer preferences, WhatsApp notes, payment proof details..."
                  className="w-full p-2 bg-white border border-stone-300 rounded-lg text-xs text-charcoal"
                />
                <button
                  type="button"
                  onClick={() => updateOrder(selectedOrder.id, { admin_notes: adminNotesInput })}
                  className="px-3 py-1 bg-stone-200 hover:bg-stone-300 text-charcoal font-semibold rounded-lg text-xs"
                >
                  Save Admin Notes
                </button>
              </div>

              {/* Courier & Tracking Assignment */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
                <div className="font-bold text-charcoal uppercase tracking-wider text-[11px]">Shipping Details</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-stone-500 uppercase">Courier Partner</label>
                    <input
                      type="text"
                      value={courierInput}
                      onChange={e => setCourierInput(e.target.value)}
                      placeholder="e.g. Delhivery, BlueDart"
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-500 uppercase">AWB / Tracking Number</label>
                    <input
                      type="text"
                      value={awbInput}
                      onChange={e => setAwbInput(e.target.value)}
                      placeholder="e.g. 123456789"
                      className="w-full px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs mt-1"
                    />
                  </div>
                </div>
                <button
                  onClick={() => updateOrder(selectedOrder.id, { courier_name: courierInput, awb_number: awbInput })}
                  className="px-3 py-1 bg-stone-200 hover:bg-stone-300 text-charcoal font-semibold rounded-lg text-xs"
                >
                  Save Shipping Details
                </button>
              </div>

              {/* Status Flow Actions */}
              <div className="border-t border-stone-200 pt-4 space-y-3">
                <div className="font-bold text-charcoal uppercase tracking-wider text-[11px]">Manual Status Transitions</div>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.fulfillment_status === 'NEW' && selectedOrder.payment_status !== 'CANCELLED' && (
                    <button
                      onClick={() => updateOrder(selectedOrder.id, { fulfillment_status: 'CONFIRMED' })}
                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 rounded-lg font-bold"
                    >
                      Confirm Order →
                    </button>
                  )}
                  {selectedOrder.fulfillment_status === 'CONFIRMED' && selectedOrder.payment_status !== 'CANCELLED' && (
                    <button
                      onClick={() => updateOrder(selectedOrder.id, { fulfillment_status: 'SHIPPED', courier_name: courierInput, awb_number: awbInput })}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg font-bold"
                    >
                      Mark Shipped →
                    </button>
                  )}
                  {selectedOrder.fulfillment_status === 'SHIPPED' && selectedOrder.payment_status !== 'CANCELLED' && (
                    <button
                      onClick={() => updateOrder(selectedOrder.id, { fulfillment_status: 'DELIVERED' })}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold"
                    >
                      Mark Delivered ✓
                    </button>
                  )}
                  {selectedOrder.payment_status === 'AWAITING_PAYMENT' && (
                    <button
                      onClick={() => updateOrder(selectedOrder.id, { payment_status: 'PAID' })}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold"
                    >
                      Mark Payment as Paid ✓
                    </button>
                  )}
                  {selectedOrder.payment_status !== 'CANCELLED' && selectedOrder.fulfillment_status !== 'DELIVERED' && (
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to cancel this order?')) {
                          updateOrder(selectedOrder.id, { payment_status: 'CANCELLED' });
                        }
                      }}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg font-bold"
                    >
                      Cancel Order ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
