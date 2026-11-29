import { useState, useEffect } from 'react';

interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  total_inr: number;
  subtotal_inr: number;
  discount_inr: number;
  status: string;
  payment_method: string;
  items_json: string;
  notes: string | null;
  created_at: string;
}

export default function OrderManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const fetchOrders = () => {
    setLoading(true);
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

  const updateOrderStatus = async (orderId: number, nextStatus: string) => {
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status: nextStatus })
      });
      if (res.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
        }
      }
    } catch (err) {
      alert('Failed to update status');
    }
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
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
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
                  <th className="p-4">Amount</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-stone-50/80 transition">
                    <td className="p-4 font-mono font-bold text-charcoal">{order.order_number}</td>
                    <td className="p-4 text-stone-800 font-medium">{order.customer_name}</td>
                    <td className="p-4 text-stone-600">{order.customer_phone}</td>
                    <td className="p-4 font-bold text-charcoal">₹{order.total_inr.toLocaleString('en-IN')}</td>
                    <td className="p-4 capitalize text-stone-600">{order.payment_method || 'COD'}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                        order.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                        order.status === 'dispatched' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'confirmed' ? 'bg-amber-100 text-amber-800' :
                        order.status === 'cancelled' ? 'bg-rose-100 text-rose-800' :
                        'bg-stone-100 text-stone-700'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="p-4 text-stone-500">{new Date(order.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="px-3 py-1 bg-stone-100 hover:bg-stone-200 text-charcoal rounded-lg font-semibold text-[11px] transition"
                      >
                        View Details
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
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <div>
                <h3 className="font-serif font-bold text-base text-charcoal">Order #{selectedOrder.order_number}</h3>
                <p className="text-xs text-stone-500">Placed on {new Date(selectedOrder.created_at).toLocaleString('en-IN')}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-stone-400 hover:text-stone-700 p-2 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4 bg-stone-50 p-4 rounded-xl border border-stone-200">
                <div>
                  <div className="text-[10px] uppercase font-bold text-stone-400">Customer</div>
                  <div className="font-bold text-charcoal mt-0.5">{selectedOrder.customer_name}</div>
                  <div className="text-stone-600">{selectedOrder.customer_phone}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-stone-400">Shipping Address</div>
                  <div className="text-stone-700 mt-0.5 whitespace-pre-wrap">{selectedOrder.shipping_address}</div>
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
                          <div className="text-[11px] text-stone-500">Qty: {it.quantity || 1} {it.size ? `• Size: ${it.size}` : ''} {it.color ? `• Color: ${it.color}` : ''}</div>
                        </div>
                        <div className="font-bold text-charcoal">₹{(it.price || it.sale_price || 0).toLocaleString('en-IN')}</div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Status Flow Actions */}
              <div className="border-t border-stone-200 pt-4">
                <div className="font-bold text-charcoal mb-2 uppercase tracking-wider text-[11px]">Advance Order Status</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => updateOrderStatus(selectedOrder.id, 'confirmed')}
                    className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg font-bold"
                  >
                    Mark Confirmed
                  </button>
                  <button
                    onClick={() => updateOrderStatus(selectedOrder.id, 'dispatched')}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg font-bold"
                  >
                    Mark Dispatched
                  </button>
                  <button
                    onClick={() => updateOrderStatus(selectedOrder.id, 'delivered')}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg font-bold"
                  >
                    Mark Delivered
                  </button>
                  <button
                    onClick={() => updateOrderStatus(selectedOrder.id, 'cancelled')}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg font-bold"
                  >
                    Cancel Order
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
