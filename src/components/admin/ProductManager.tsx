import React, { useState, useEffect } from 'react';
import ProductEditDrawer from './ProductEditDrawer';

interface ProductItem {
  id: number;
  sku: string;
  slug: string;
  name: string;
  category: string;
  category_slug: string;
  base_type: string;
  base_construction: string;
  price_inr: number;
  sale_price_inr: number | null;
  in_stock: number;
  publication_status: string;
  availability_status: string;
  thumbnail: string;
  variant_count: number;
  version: number;
}

export default function ProductManager() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBaseType, setSelectedBaseType] = useState('');
  const [selectedStock, setSelectedStock] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [tempPrice, setTempPrice] = useState<number>(0);
  const [tempSalePrice, setTempSalePrice] = useState<number | ''>('');

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const fetchProducts = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('q', search);
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedBaseType) params.append('base_type', selectedBaseType);
    if (selectedStock) params.append('stock', selectedStock);

    fetch(`/api/admin/products?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (data.products) setProducts(data.products);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory, selectedBaseType, selectedStock]);

  const togglePublication = async (product: ProductItem) => {
    const nextStatus = product.publication_status === 'published' ? 'draft' : 'published';
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, publication_status: nextStatus } : p));

    try {
      await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: product.id, publication_status: nextStatus })
      });
    } catch {
      fetchProducts(); // rollback on failure
    }
  };

  const toggleStock = async (product: ProductItem) => {
    const isNowAvailable = product.availability_status !== 'available';
    const nextAvail = isNowAvailable ? 'available' : 'unavailable';
    const nextInStock = isNowAvailable ? 1 : 0;

    setProducts(prev => prev.map(p => p.id === product.id ? {
      ...p,
      availability_status: nextAvail,
      in_stock: nextInStock
    } : p));

    try {
      await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: product.id,
          availability_status: nextAvail,
          in_stock: nextInStock
        })
      });
    } catch {
      fetchProducts();
    }
  };

  const handleSavePrice = async (id: number) => {
    try {
      await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          price_inr: tempPrice,
          sale_price_inr: tempSalePrice !== '' ? tempSalePrice : null
        })
      });
      setProducts(prev => prev.map(p => p.id === id ? {
        ...p,
        price_inr: tempPrice,
        sale_price_inr: tempSalePrice !== '' ? Number(tempSalePrice) : null
      } : p));
    } finally {
      setEditingPriceId(null);
    }
  };

  const handleSoftDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to archive "${name}"? It will be safely hidden from customers.`)) return;

    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch (err) {
      alert('Failed to archive product');
    }
  };

  return (
    <div className="space-y-6">
      {/*  */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/*  */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] flex-1">
            <input
              type="text"
              placeholder="Search by name, SKU, or slug..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-stone-300 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <svg className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
          </div>

          <select
            value={selectedBaseType}
            onChange={e => setSelectedBaseType(e.target.value)}
            className="px-3 py-2 border border-stone-300 rounded-xl text-xs bg-white text-stone-700"
          >
            <option value="">All Base Types</option>
            <option value="Lace">Lace</option>
            <option value="Skin">Skin</option>
            <option value="Monofilament">Monofilament</option>
            <option value="Wig">Wig</option>
            <option value="Accessory">Accessory</option>
          </select>

          <select
            value={selectedStock}
            onChange={e => setSelectedStock(e.target.value)}
            className="px-3 py-2 border border-stone-300 rounded-xl text-xs bg-white text-stone-700"
          >
            <option value="">All Availability</option>
            <option value="in_stock">Available Online</option>
            <option value="out_of_stock">Unavailable / Out of Stock</option>
          </select>
        </div>

        {/*  */}
        <button
          onClick={() => {
            setSelectedProductId(null);
            setDrawerOpen(true);
          }}
          className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold text-xs rounded-xl shadow transition shrink-0 flex items-center justify-center space-x-1.5"
        >
          <span>+ Add Product</span>
        </button>
      </div>

      {/*  */}
      {loading ? (
        <div className="py-24 text-center text-xs text-stone-400">Loading catalog from D1...</div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center bg-white rounded-2xl border border-stone-200 p-8">
          <p className="text-sm font-semibold text-stone-600">No products found matching your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {products.map(product => {
            const hasSale = product.sale_price_inr && product.sale_price_inr < product.price_inr;
            const discountPct = hasSale
              ? Math.round(((product.price_inr - product.sale_price_inr!) / product.price_inr) * 100)
              : null;
            const isAvailable = product.availability_status === 'available' && product.in_stock === 1;

            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                {/*  */}
                <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden group">
                  <img
                    src={product.thumbnail}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />

                  {/*  */}
                  <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/95 text-charcoal shadow-sm">
                      {product.base_construction || product.base_type}
                    </span>
                    {discountPct && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white shadow-sm">
                        {discountPct}% OFF
                      </span>
                    )}
                  </div>

                  {/*  */}
                  <div className="absolute top-2 right-2">
                    <button
                      onClick={() => togglePublication(product)}
                      title="Click to toggle publication"
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm transition ${
                        product.publication_status === 'published'
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-amber-500 text-white hover:bg-amber-600'
                      }`}
                    >
                      {product.publication_status === 'published' ? '● Published' : '○ Draft'}
                    </button>
                  </div>
                </div>

                {/*  */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-stone-400 mb-1">
                      <span className="font-mono">{product.sku}</span>
                      <span>{product.variant_count} variants</span>
                    </div>

                    <h4 className="font-serif font-bold text-sm text-charcoal line-clamp-2 leading-snug">
                      {product.name}
                    </h4>
                  </div>

                  {/*  */}
                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    {editingPriceId === product.id ? (
                      <div className="flex items-center space-x-1.5">
                        <input
                          type="number"
                          value={tempSalePrice}
                          onChange={e => setTempSalePrice(e.target.value ? Number(e.target.value) : '')}
                          placeholder="Sale ₹"
                          className="w-16 px-1.5 py-1 text-xs border rounded"
                        />
                        <button
                          onClick={() => handleSavePrice(product.id)}
                          className="px-2 py-1 bg-emerald-600 text-white text-[11px] rounded font-bold"
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => setEditingPriceId(null)}
                          className="px-2 py-1 bg-stone-200 text-stone-700 text-[11px] rounded"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => {
                          setEditingPriceId(product.id);
                          setTempPrice(product.price_inr);
                          setTempSalePrice(product.sale_price_inr || '');
                        }}
                        className="cursor-pointer group flex items-baseline space-x-1.5"
                        title="Click to quick-edit price"
                      >
                        <span className="text-sm font-bold text-charcoal">
                          ₹{(product.sale_price_inr || product.price_inr).toLocaleString('en-IN')}
                        </span>
                        {hasSale && (
                          <span className="text-[11px] text-stone-400 line-through">
                            ₹{product.price_inr.toLocaleString('en-IN')}
                          </span>
                        )}
                        <span className="text-[10px] text-stone-300 group-hover:text-primary transition">✏️</span>
                      </div>
                    )}

                    {/*  */}
                    <button
                      onClick={() => toggleStock(product)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        isAvailable
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                      }`}
                    >
                      {isAvailable ? '✓ In Stock' : '⚠️ Out of Stock'}
                    </button>
                  </div>

                  {/*  */}
                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedProductId(product.id);
                        setDrawerOpen(true);
                      }}
                      className="flex-1 py-1.5 bg-stone-100 hover:bg-stone-200 text-charcoal font-semibold text-xs rounded-lg transition"
                    >
                      Edit Details & Variants
                    </button>

                    <button
                      onClick={() => handleSoftDelete(product.id, product.name)}
                      title="Archive product safely"
                      className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/*  */}
      <ProductEditDrawer
        productId={selectedProductId}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={fetchProducts}
      />
    </div>
  );
}
