import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Heart, 
  MapPin, 
  User, 
  LogOut, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  ExternalLink, 
  MessageSquare, 
  ShoppingBag, 
  Link as LinkIcon,
  AlertCircle,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { useCartStore } from '../../lib/cartStore';

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatar_url?: string | null;
  created_at?: string;
}

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  variant_title?: string;
  attributes?: Record<string, string>;
}

interface CustomerOrder {
  id: number;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string | null;
  shipping_address: any;
  items: OrderItem[];
  subtotal_inr: number;
  discount_inr: number;
  total_inr: number;
  coupon_code: string | null;
  payment_status: 'AWAITING_PAYMENT' | 'PAID' | 'CANCELLED';
  fulfillment_status: 'NEW' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED';
  address_status: 'PENDING_CONFIRMATION' | 'CONFIRMED';
  invoice_url: string;
  created_at: string;
}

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

interface WishlistItem {
  wishlist_id: number;
  product_id: number;
  name: string;
  slug: string;
  price_inr: number;
  sale_price_inr: number | null;
  base_type: string;
  department: string;
  image_url: string | null;
  in_stock: number;
}

export default function CustomerDashboard({ initialCustomer }: { initialCustomer: Customer }) {
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>('orders');
  const [customer, setCustomer] = useState<Customer>(initialCustomer);

  // Data states
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Claim Order Modal State
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimOrderNumber, setClaimOrderNumber] = useState('');
  const [claimToken, setClaimToken] = useState('');
  const [claiming, setClaiming] = useState(false);

  // Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [addrIsDefault, setAddrIsDefault] = useState(false);

  // Profile Form State
  const [profileName, setProfileName] = useState(customer.name);
  const [profilePhone, setProfilePhone] = useState(customer.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const { addItem } = useCartStore();

  // Load URL tab param on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'wishlist' || tab === 'addresses' || tab === 'profile' || tab === 'orders') {
        setActiveTab(tab);
      }
    }
    loadOrders();
    loadWishlist();
    loadAddresses();
  }, []);

  const loadOrders = async () => {
    try {
      const res = await fetch('/api/customer/orders');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setOrders(data.orders || []);
      }
    } catch (e) {
      console.warn('Orders load error:', e);
    }
  };

  const loadWishlist = async () => {
    try {
      const res = await fetch('/api/customer/wishlist');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setWishlist(data.items || []);
      }
    } catch (e) {
      console.warn('Wishlist load error:', e);
    }
  };

  const loadAddresses = async () => {
    try {
      const res = await fetch('/api/customer/addresses');
      if (res.ok) {
        const data = await res.json();
        if (data.success) setAddresses(data.addresses || []);
      }
    } catch (e) {
      console.warn('Addresses load error:', e);
    }
  };

  const handleLogout = async () => {
    if (!confirm('Are you sure you want to sign out?')) return;
    try {
      await fetch('/api/customer/logout', { method: 'POST' });
      window.location.href = '/';
    } catch {
      window.location.href = '/';
    }
  };

  const handleRemoveWishlist = async (productId: number) => {
    try {
      const res = await fetch(`/api/customer/wishlist/${productId}`, { method: 'DELETE' });
      if (res.ok) {
        setWishlist(prev => prev.filter(item => item.product_id !== productId));
      }
    } catch (e) {
      console.error('Remove wishlist error:', e);
    }
  };

  const handleClaimOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!claimOrderNumber.trim() || !claimToken.trim()) {
      return setErrorMsg('Please enter both the Order Number and Invoice Token.');
    }

    setClaiming(true);
    try {
      const res = await fetch('/api/customer/orders/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_number: claimOrderNumber.trim(),
          invoice_token: claimToken.trim()
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to link order.');
      }

      setSuccessMsg(data.message || 'Order successfully linked!');
      setShowClaimModal(false);
      setClaimOrderNumber('');
      setClaimToken('');
      loadOrders();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error linking order.');
    } finally {
      setClaiming(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!addrRecipient.trim() || !addrLine1.trim() || !addrCity.trim() || !addrPincode.trim()) {
      return setErrorMsg('Recipient name, address, city, and PIN code are required.');
    }

    const payload = {
      recipient_name: addrRecipient.trim(),
      phone: addrPhone.trim(),
      address_line1: addrLine1.trim(),
      address_line2: addrLine2.trim() || undefined,
      landmark: addrLandmark.trim() || undefined,
      city: addrCity.trim(),
      state: addrState.trim() || 'India',
      pincode: addrPincode.trim(),
      country: 'India',
      is_default: addrIsDefault ? 1 : 0
    };

    try {
      const endpoint = editingAddressId ? `/api/customer/addresses/${editingAddressId}` : '/api/customer/addresses';
      const method = editingAddressId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save address.');
      }

      setSuccessMsg(editingAddressId ? 'Address updated successfully!' : 'Address added successfully!');
      setShowAddressModal(false);
      resetAddressForm();
      loadAddresses();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving address.');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    if (!confirm('Are you sure you want to delete this address?')) return;
    try {
      const res = await fetch(`/api/customer/addresses/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadAddresses();
      }
    } catch (e) {
      console.error('Delete address error:', e);
    }
  };

  const handleSetDefaultAddress = async (id: number) => {
    try {
      const res = await fetch(`/api/customer/addresses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_default: 1 })
      });
      if (res.ok) {
        loadAddresses();
      }
    } catch (e) {
      console.error('Set default address error:', e);
    }
  };

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddrRecipient(addr.recipient_name);
    setAddrPhone(addr.phone);
    setAddrLine1(addr.address_line1);
    setAddrLine2(addr.address_line2 || '');
    setAddrLandmark(addr.landmark || '');
    setAddrCity(addr.city);
    setAddrState(addr.state);
    setAddrPincode(addr.pincode);
    setAddrIsDefault(addr.is_default === 1);
    setShowAddressModal(true);
  };

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAddrRecipient(customer.name || '');
    setAddrPhone(customer.phone || '');
    setAddrLine1('');
    setAddrLine2('');
    setAddrLandmark('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setAddrIsDefault(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSavingProfile(true);

    try {
      const res = await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileName.trim(),
          phone: profilePhone.trim()
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      setCustomer(data.profile);
      setSuccessMsg('Profile updated successfully!');
    } catch (err: any) {
      setErrorMsg(err.message || 'Error updating profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Sidebar Navigation */}
      <div className="lg:col-span-3 space-y-4">
        {/* Customer Badge */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-primary/20 text-primary border-2 border-primary flex items-center justify-center font-serif font-bold text-2xl overflow-hidden">
            {customer.avatar_url ? (
              <img src={customer.avatar_url} alt={customer.name} className="w-full h-full object-cover" />
            ) : (
              customer.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <h3 className="font-serif font-bold text-charcoal text-base">{customer.name}</h3>
            <p className="text-xs text-stone-500 truncate max-w-[200px] mx-auto">{customer.email}</p>
          </div>
          <span className="inline-block px-3 py-1 bg-stone-100 rounded-full text-[10px] font-bold uppercase tracking-wider text-stone-600">
            Verified Customer
          </span>
        </div>

        {/* Tab Buttons */}
        <div className="bg-white rounded-2xl p-2 border border-stone-200 space-y-1">
          <button
            type="button"
            onClick={() => { setActiveTab('orders'); setErrorMsg(null); setSuccessMsg(null); }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'orders'
                ? 'bg-primary text-charcoal shadow-sm'
                : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Package className="w-4 h-4" />
              <span>My Orders</span>
            </div>
            {orders.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'orders' ? 'bg-charcoal text-white' : 'bg-stone-100 text-stone-700'}`}>
                {orders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('wishlist'); setErrorMsg(null); setSuccessMsg(null); }}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'wishlist'
                ? 'bg-primary text-charcoal shadow-sm'
                : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Heart className="w-4 h-4" />
              <span>My Wishlist</span>
            </div>
            {wishlist.length > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeTab === 'wishlist' ? 'bg-charcoal text-white' : 'bg-stone-100 text-stone-700'}`}>
                {wishlist.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('addresses'); setErrorMsg(null); setSuccessMsg(null); }}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'addresses'
                ? 'bg-primary text-charcoal shadow-sm'
                : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Saved Addresses</span>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('profile'); setErrorMsg(null); setSuccessMsg(null); }}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'profile'
                ? 'bg-primary text-charcoal shadow-sm'
                : 'text-stone-600 hover:bg-stone-50'
            }`}
          >
            <User className="w-4 h-4" />
            <span>My Profile</span>
          </button>

          <div className="pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Pane */}
      <div className="lg:col-span-9 space-y-6">
        {/* Global Notifications */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button type="button" onClick={() => setErrorMsg(null)} className="text-red-500 font-bold ml-2">&times;</button>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button type="button" onClick={() => setSuccessMsg(null)} className="text-emerald-500 font-bold ml-2">&times;</button>
          </div>
        )}

        {/* TAB 1: MY ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-charcoal">My Orders</h2>
                <p className="text-xs text-stone-500">Track order statuses, invoices, and WhatsApp confirmations.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowClaimModal(true)}
                className="inline-flex items-center space-x-2 px-4 py-2 border border-stone-300 hover:border-primary bg-white rounded-xl text-xs font-semibold text-charcoal transition shadow-sm"
              >
                <LinkIcon className="w-3.5 h-3.5 text-primary" />
                <span>Link a Previous Guest Order</span>
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 space-y-4">
                <ShoppingBag className="w-12 h-12 mx-auto text-stone-300" />
                <h4 className="font-serif font-bold text-lg text-charcoal">No Orders Placed Yet</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Explore our handcrafted natural hair systems, custom lace toupees and maintenance products.
                </p>
                <a
                  href="/products"
                  className="inline-block px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs transition"
                >
                  Browse Catalog
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map(order => (
                  <div key={order.id} className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
                    {/* Header: Order Number & Date & Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-sm text-charcoal">{order.order_number}</span>
                          <span className="text-stone-300">•</span>
                          <span className="text-xs text-stone-500">{order.created_at?.slice(0, 10)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Payment Status Tag */}
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          order.payment_status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : order.payment_status === 'CANCELLED'
                            ? 'bg-red-100 text-red-800 border border-red-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          {order.payment_status === 'PAID' ? 'Payment Verified' : order.payment_status === 'CANCELLED' ? 'Cancelled' : 'Awaiting UPI Payment'}
                        </span>

                        {/* Fulfilment Status Tag */}
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          order.fulfillment_status === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : order.fulfillment_status === 'SHIPPED'
                            ? 'bg-blue-100 text-blue-800'
                            : order.fulfillment_status === 'CONFIRMED'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}>
                          Status: {order.fulfillment_status}
                        </span>

                        {/* Address Confirmation Tag */}
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          order.address_status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {order.address_status === 'CONFIRMED' ? 'Address Confirmed' : 'Address Pending WhatsApp Confirmation'}
                        </span>
                      </div>
                    </div>

                    {/* Ordered Items List */}
                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-charcoal">{item.name}</span>
                            {item.variant_title && (
                              <span className="block text-[11px] text-stone-500 font-mono">[{item.variant_title}]</span>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-stone-500">Qty: {item.quantity} × </span>
                            <span className="font-bold text-charcoal">₹{item.price.toLocaleString('en-IN')}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer: Total & Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-stone-100">
                      <div>
                        <span className="text-xs text-stone-500">Total Payable: </span>
                        <span className="font-serif text-lg font-bold text-charcoal">₹{order.total_inr.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* WhatsApp stylist link */}
                        <a
                          href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hi Master Stylist Shamim, I have a question regarding my Order ${order.order_number}.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WhatsApp Expert</span>
                        </a>

                        {/* Invoice Link */}
                        <a
                          href={order.invoice_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-charcoal rounded-lg text-xs font-semibold transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                          <span>View Invoice</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY WISHLIST */}
        {activeTab === 'wishlist' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold text-charcoal">My Wishlist</h2>
              <p className="text-xs text-stone-500">Hair patches and accessories saved to your private collection.</p>
            </div>

            {wishlist.length === 0 ? (
              <div className="space-y-8">
                <div className="bg-white rounded-2xl p-8 sm:p-10 text-center border border-stone-200 space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-red-50 flex items-center justify-center text-red-400">
                    <Heart className="w-7 h-7" />
                  </div>
                  <h4 className="font-serif font-bold text-lg text-charcoal">Your Wishlist is Empty</h4>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                    Browse our natural human hair systems and tap the heart icon to save favorite units here.
                  </p>
                  <a
                    href="/products"
                    className="inline-block px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs transition shadow-sm"
                  >
                    Explore Full Catalog
                  </a>
                </div>

                {/* 3 Featured Quick-Add Recommendations */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-base text-charcoal flex items-center gap-2">
                      <span>✨</span>
                      <span>Recommended Hair Systems</span>
                    </h3>
                    <a href="/products" className="text-xs font-bold text-primary hover:underline">View All →</a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        id: 3142,
                        name: 'French Lace Hair Patch for Men',
                        slug: 'french-lace-hair-patch-for-men',
                        price: 11999,
                        base: 'French Lace',
                        image: '/images/products/french-lace-hair-patch-for-men.webp'
                      },
                      {
                        id: 3180,
                        name: 'Miracle 0.04mm Thin Skin Hair Patch',
                        slug: 'miracle-pu-thin-skin-patch',
                        price: 12999,
                        base: 'Thin Skin',
                        image: '/images/products/miracle-pu-thin-skin-patch.webp'
                      },
                      {
                        id: 3160,
                        name: 'Silk Base Front Lace Hair System',
                        slug: 'silk-base-front-lace-hair-system',
                        price: 15999,
                        base: 'Silk Base',
                        image: '/images/products/silk-base-front-lace-hair-system.webp'
                      }
                    ].map(rec => (
                      <div key={rec.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group">
                        <div className="relative aspect-square bg-stone-100 overflow-hidden">
                          <img
                            src={rec.image}
                            alt={rec.name}
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (target.src !== window.location.origin + '/images/placeholder.svg') {
                                target.src = '/images/placeholder.svg';
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 bg-charcoal/85 text-white backdrop-blur text-[9px] font-semibold rounded uppercase tracking-wider">
                            {rec.base}
                          </span>
                        </div>
                        <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="font-serif font-bold text-charcoal text-xs line-clamp-1 group-hover:text-primary transition">
                              <a href={`/products/${rec.slug}`}>{rec.name}</a>
                            </h4>
                            <div className="text-xs font-bold text-charcoal mt-1">
                              ₹{rec.price.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                            <a
                              href={`/products/${rec.slug}`}
                              className="w-full text-center py-1.5 px-3 bg-charcoal hover:bg-stone-800 text-white rounded-lg text-[11px] font-bold transition"
                            >
                              View System
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {wishlist.map(item => (
                  <div key={item.wishlist_id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm flex flex-col justify-between">
                    <div className="relative aspect-square bg-stone-100">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">No image</div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveWishlist(item.product_id)}
                        className="absolute top-3 right-3 p-2 bg-white/90 hover:bg-red-50 text-stone-400 hover:text-red-600 rounded-full shadow transition"
                        title="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.base_type || 'Hair System'}</span>
                        <h4 className="font-serif font-bold text-charcoal text-sm line-clamp-1">{item.name}</h4>
                        <div className="mt-1 flex items-baseline space-x-2">
                          <span className="font-bold text-charcoal text-base">
                            ₹{(item.sale_price_inr || item.price_inr).toLocaleString('en-IN')}
                          </span>
                          {item.sale_price_inr && item.sale_price_inr < item.price_inr && (
                            <span className="text-xs text-stone-400 line-through">₹{item.price_inr.toLocaleString('en-IN')}</span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => {
                            addItem({
                              id: item.product_id,
                              slug: item.slug,
                              name: item.name,
                              price: item.sale_price_inr || item.price_inr,
                              quantity: 1,
                              image: item.image_url || '',
                              selectedAttributes: {}
                            });
                            setSuccessMsg(`Added "${item.name}" to your bag!`);
                          }}
                          className="w-full py-2 bg-charcoal hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Bag</span>
                        </button>

                        <a
                          href={`/products/${item.slug}`}
                          className="block text-center text-xs text-stone-500 hover:text-charcoal font-semibold underline"
                        >
                          View Details
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SAVED ADDRESSES */}
        {activeTab === 'addresses' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-charcoal">Delivery Addresses</h2>
                <p className="text-xs text-stone-500">Manage saved addresses for 1-click checkout selection.</p>
              </div>
              <button
                type="button"
                onClick={() => { resetAddressForm(); setShowAddressModal(true); }}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-primary hover:bg-primary-hover text-charcoal rounded-xl text-xs font-bold transition shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Address</span>
              </button>
            </div>

            {addresses.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 space-y-4">
                <MapPin className="w-12 h-12 mx-auto text-stone-300" />
                <h4 className="font-serif font-bold text-lg text-charcoal">No Saved Addresses</h4>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Save your home or salon delivery address to speed up future orders.
                </p>
                <button
                  type="button"
                  onClick={() => { resetAddressForm(); setShowAddressModal(true); }}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs transition"
                >
                  Add Your First Address
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {addresses.map(addr => (
                  <div
                    key={addr.id}
                    className={`bg-white rounded-2xl p-6 border transition relative flex flex-col justify-between ${
                      addr.is_default === 1 ? 'border-primary shadow-sm bg-primary/[0.02]' : 'border-stone-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-charcoal text-sm">{addr.recipient_name}</span>
                        {addr.is_default === 1 && (
                          <span className="px-2.5 py-0.5 bg-primary/20 text-charcoal rounded-full text-[10px] font-bold uppercase tracking-wider">
                            Default Address
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-600 leading-relaxed">
                        {addr.address_line1}
                        {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                        {addr.landmark ? `, Near ${addr.landmark}` : ''}
                        <br />
                        {addr.city}, {addr.state} - <strong className="font-mono">{addr.pincode}</strong>
                        <br />
                        {addr.country}
                      </p>

                      <p className="text-xs text-stone-500 font-mono">Mobile: +91 {addr.phone}</p>
                    </div>

                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-stone-100 text-xs">
                      <div className="flex items-center space-x-3">
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="text-stone-500 hover:text-charcoal font-semibold flex items-center space-x-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-red-500 hover:text-red-700 font-semibold flex items-center space-x-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>

                      {addr.is_default !== 1 && (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr.id)}
                          className="text-primary font-bold hover:underline"
                        >
                          Make Default
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: MY PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm max-w-xl space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-bold text-charcoal">Account Profile</h2>
              <p className="text-xs text-stone-500">Update your verified personal details and WhatsApp contact number.</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Email Address</label>
                <input
                  type="email"
                  disabled
                  value={customer.email}
                  className="w-full px-3 py-2.5 bg-stone-100 border border-stone-200 rounded-xl text-xs sm:text-sm text-stone-500 cursor-not-allowed"
                />
                <span className="text-[11px] text-stone-400 mt-1 block">Email is verified and locked to your login provider.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  WhatsApp Contact Mobile Number
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-stone-200 bg-stone-100 text-stone-500 text-xs sm:text-sm">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={e => setProfilePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    maxLength={10}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-r-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs sm:text-sm shadow-sm transition disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* MODAL 1: LINK PREVIOUS GUEST ORDER */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h3 className="font-serif font-bold text-lg text-charcoal">Link a Previous Order</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClaimModal(false)}
                className="text-stone-400 hover:text-charcoal font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              Placed an order as a guest earlier? Enter the <strong>Order Number</strong> and private <strong>Invoice Token</strong> (found on your order receipt / WhatsApp confirmation) to link it securely to this account.
            </p>

            <form onSubmit={handleClaimOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Order Reference</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SHW-2026-1234"
                  value={claimOrderNumber}
                  onChange={e => setClaimOrderNumber(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-mono text-charcoal uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Invoice Token</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. a7d8e64c-..."
                  value={claimToken}
                  onChange={e => setClaimToken(e.target.value.trim())}
                  className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-mono text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-500 hover:text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={claiming}
                  className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs shadow transition disabled:opacity-50"
                >
                  {claiming ? 'Verifying...' : 'Verify & Link Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD / EDIT ADDRESS */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-4 border border-stone-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif font-bold text-lg text-charcoal">
                {editingAddressId ? 'Edit Address' : 'Add New Delivery Address'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="text-stone-400 hover:text-charcoal font-bold text-lg"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={addrRecipient}
                    onChange={e => setAddrRecipient(e.target.value)}
                    placeholder="Recipient's Name"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={addrPhone}
                    onChange={e => setAddrPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile"
                    maxLength={10}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Flat / House / Street Address</label>
                <input
                  type="text"
                  required
                  value={addrLine1}
                  onChange={e => setAddrLine1(e.target.value)}
                  placeholder="House / Flat No., Building, Street"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Area / Colony</label>
                  <input
                    type="text"
                    value={addrLine2}
                    onChange={e => setAddrLine2(e.target.value)}
                    placeholder="Area, Sector"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Landmark (Optional)</label>
                  <input
                    type="text"
                    value={addrLandmark}
                    onChange={e => setAddrLandmark(e.target.value)}
                    placeholder="Near Metro Station, etc."
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    value={addrPincode}
                    onChange={e => setAddrPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6 digits"
                    maxLength={6}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-mono text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={addrCity}
                    onChange={e => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={addrState}
                    onChange={e => setAddrState(e.target.value)}
                    placeholder="State"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="addr_default"
                  checked={addrIsDefault}
                  onChange={e => setAddrIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded text-primary focus:ring-primary"
                />
                <label htmlFor="addr_default" className="text-xs font-medium text-charcoal select-none">
                  Set as default delivery address
                </label>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-500 hover:text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs shadow transition"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
