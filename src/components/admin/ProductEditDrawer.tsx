import React, { useState, useEffect } from 'react';

interface Variant {
  id?: number;
  variant_sku?: string;
  title?: string;
  size?: string;
  color?: string;
  hair_length?: string;
  density?: string;
  price_inr: number;
  sale_price_inr?: number | null;
  stock_quantity: number;
  is_available: number;
}

interface ProductDrawerProps {
  productId: number | null; // null means create mode
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductEditDrawer({ productId, isOpen, onClose, onSaved }: ProductDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Lace Hair Patches for Men');
  const [categorySlug, setCategorySlug] = useState('lace-hair-patches');
  const [department, setDepartment] = useState<'men-hair-patches' | 'women-hair' | 'accessories'>('men-hair-patches');
  const [baseType, setBaseType] = useState('Lace');
  const [baseConstruction, setBaseConstruction] = useState('French Lace');
  const [priceInr, setPriceInr] = useState<number>(14999);
  const [salePriceInr, setSalePriceInr] = useState<number | ''>('');
  const [shortDescription, setShortDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<Record<string, string[]>>({});
  const [variants, setVariants] = useState<Variant[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (productId) {
      setLoading(true);
      fetch(`/api/admin/products/${productId}`)
        .then(res => res.json())
        .then(data => {
          if (data.product) {
            const p = data.product;
            setName(p.name || '');
            setSlug(p.slug || '');
            setSku(p.sku || '');
            setCategory(p.category || 'Lace Hair Patches for Men');
            setCategorySlug(p.category_slug || 'lace-hair-patches');
            setDepartment(p.department || 'men-hair-patches');
            setBaseType(p.base_type || 'Lace');
            setBaseConstruction(p.base_construction || 'French Lace');
            setPriceInr(p.price_inr || 0);
            setSalePriceInr(p.sale_price_inr || '');
            setShortDescription(p.short_description || '');

            let parsedImages = [];
            try {
              parsedImages = JSON.parse(p.images_json || '[]');
            } catch {
              parsedImages = [];
            }
            setImages(parsedImages);

            let parsedAttrs: Record<string, string[]> = {};
            try {
              parsedAttrs = JSON.parse(p.attributes_json || '{}');
            } catch {
              parsedAttrs = {};
            }
            setAttributes(parsedAttrs);
            setVariants(data.variants || []);
          }
        })
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      // Reset for Create Mode
      setName('');
      setSlug('');
      setSku(`SKU-${Date.now().toString().slice(-6)}`);
      setCategory('Lace Hair Patches for Men');
      setCategorySlug('lace-hair-patches');
      setDepartment('men-hair-patches');
      setBaseType('Lace');
      setBaseConstruction('French Lace');
      setPriceInr(14999);
      setSalePriceInr(11999);
      setShortDescription('');
      setImages([]);
      setAttributes({
        Size: ['8x6', '9x6', '10x7'],
        Color: ['Black', 'Dark Brown'],
        Density: ['High', 'Medium', 'Low'],
        Base: ['French Lace']
      });
      setVariants([
        { size: '8x6', color: 'Black', density: 'Medium', price_inr: 14999, sale_price_inr: 11999, stock_quantity: 10, is_available: 1 },
        { size: '9x6', color: 'Black', density: 'Medium', price_inr: 14999, sale_price_inr: 11999, stock_quantity: 10, is_available: 1 },
        { size: '10x7', color: 'Black', density: 'Medium', price_inr: 14999, sale_price_inr: 11999, stock_quantity: 10, is_available: 1 }
      ]);
    }
  }, [productId, isOpen]);

  if (!isOpen) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setImages(prev => [...prev, data.url]);
      } else {
        setError(data.error || 'Failed to upload image to R2');
      }
    } catch (err: any) {
      setError(err.message || 'Image upload error');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const addVariantRow = () => {
    setVariants(prev => [
      ...prev,
      {
        size: '10x8',
        color: 'Black',
        density: 'Medium',
        price_inr: priceInr,
        sale_price_inr: salePriceInr ? Number(salePriceInr) : null,
        stock_quantity: 10,
        is_available: 1
      }
    ]);
  };

  const updateVariant = (index: number, field: keyof Variant, value: any) => {
    setVariants(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };

  const syncAttributesFromVariants = () => {
    setAttributes(prev => {
      const updated = { ...prev };
      const vSizes = Array.from(new Set(variants.map(v => v.size?.trim()).filter(Boolean))) as string[];
      const vColors = Array.from(new Set(variants.map(v => v.color?.trim()).filter(Boolean))) as string[];
      const vDensities = Array.from(new Set(variants.map(v => v.density?.trim()).filter(Boolean))) as string[];

      if (vSizes.length) updated['Size'] = Array.from(new Set([...(updated['Size'] || []), ...vSizes]));
      if (vColors.length) updated['Color'] = Array.from(new Set([...(updated['Color'] || []), ...vColors]));
      if (vDensities.length) updated['Density'] = Array.from(new Set([...(updated['Density'] || []), ...vDensities]));
      const effBase = baseConstruction || baseType;
      if (effBase && department !== 'accessories' && (!updated['Base'] || !updated['Base'].length)) {
        updated['Base'] = [effBase];
      }
      return updated;
    });
  };

  const removeAttributeOption = (attrKey: string, optVal: string) => {
    setAttributes(prev => {
      const cur = prev[attrKey] || [];
      const updated = cur.filter(v => v !== optVal);
      const next = { ...prev };
      if (updated.length === 0) {
        delete next[attrKey];
      } else {
        next[attrKey] = updated;
      }
      return next;
    });
  };

  const addAttributeOption = (attrKey: string, optVal: string) => {
    const trimmed = optVal.trim();
    if (!trimmed) return;
    setAttributes(prev => {
      const cur = prev[attrKey] || [];
      if (cur.includes(trimmed)) return prev;
      return { ...prev, [attrKey]: [...cur, trimmed] };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const effectiveAttributes: Record<string, string[]> = { ...attributes };

    // Synchronize options with variants matrix
    const variantSizes = Array.from(new Set(variants.map(v => v.size?.trim()).filter(Boolean))) as string[];
    const variantColors = Array.from(new Set(variants.map(v => v.color?.trim()).filter(Boolean))) as string[];
    const variantDensities = Array.from(new Set(variants.map(v => v.density?.trim()).filter(Boolean))) as string[];

    if (variantSizes.length > 0) {
      effectiveAttributes['Size'] = Array.from(new Set([...(effectiveAttributes['Size'] || []), ...variantSizes]));
    }
    if (variantColors.length > 0) {
      effectiveAttributes['Color'] = Array.from(new Set([...(effectiveAttributes['Color'] || []), ...variantColors]));
    }
    if (variantDensities.length > 0) {
      effectiveAttributes['Density'] = Array.from(new Set([...(effectiveAttributes['Density'] || []), ...variantDensities]));
    }
    const effBase = baseConstruction || baseType;
    if (effBase && department !== 'accessories') {
      if (!effectiveAttributes['Base'] || effectiveAttributes['Base'].length === 0) {
        effectiveAttributes['Base'] = [effBase];
      }
    }

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      sku,
      category,
      category_slug: categorySlug,
      department,
      base_type: baseType,
      base_construction: baseConstruction,
      price_inr: Number(priceInr),
      sale_price_inr: salePriceInr !== '' ? Number(salePriceInr) : null,
      short_description: shortDescription,
      images,
      attributes: effectiveAttributes,
      variants
    };

    try {
      const url = productId ? `/api/admin/products/${productId}` : '/api/admin/products';
      const method = productId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        onSaved();
        onClose();
      } else {
        setError(data.error || 'Failed to save product');
      }
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-3xl bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto">
        {/*  */}
        <div className="p-6 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h3 className="font-serif font-bold text-lg text-charcoal">
              {productId ? `Edit Product #${productId}` : 'Add New Hair System'}
            </h3>
            <p className="text-xs text-stone-500">Atomic Cloudflare D1 + R2 Synchronized</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition"
          >
            ✕
          </button>
        </div>

        {/*  */}
        <div className="p-6 space-y-6 flex-1">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-xs text-stone-400">Loading product details...</div>
          ) : (
            <form id="product-drawer-form" onSubmit={handleSave} className="space-y-6">
              {/*  */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    placeholder="french-lace-patch"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={e => setSku(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Base Type</label>
                  <select
                    value={baseType}
                    onChange={e => {
                      setBaseType(e.target.value);
                      if (e.target.value === 'Lace') setBaseConstruction('French Lace');
                      else if (e.target.value === 'Skin') setBaseConstruction('Poly Skin');
                      else if (e.target.value === 'Monofilament') setBaseConstruction('Fine Mono');
                    }}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="Lace">Lace</option>
                    <option value="Skin">Skin</option>
                    <option value="Monofilament">Monofilament</option>
                    <option value="Wig">Wig</option>
                    <option value="Accessory">Accessory</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Base Construction</label>
                  <input
                    type="text"
                    value={baseConstruction}
                    onChange={e => setBaseConstruction(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Regular MRP (₹)</label>
                  <input
                    type="number"
                    required
                    value={priceInr}
                    onChange={e => setPriceInr(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Sale Price (₹)</label>
                  <input
                    type="number"
                    value={salePriceInr}
                    onChange={e => setSalePriceInr(e.target.value ? Number(e.target.value) : '')}
                    placeholder="Leave empty if no discount"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Short Description</label>
                  <textarea
                    rows={2}
                    value={shortDescription}
                    onChange={e => setShortDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-xs focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>

              {/*  */}
              <div className="border-t border-stone-200 pt-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-charcoal uppercase tracking-wider">Product Gallery (R2)</label>
                  <label className="cursor-pointer px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-charcoal text-xs font-semibold rounded-lg transition inline-flex items-center space-x-1">
                    <span>{uploading ? 'Uploading...' : '+ Upload Image to R2'}</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>

                {images.length === 0 ? (
                  <div className="p-6 border-2 border-dashed border-stone-200 rounded-xl text-center text-xs text-stone-400">
                    No images uploaded yet. Click "+ Upload Image to R2" to upload.
                  </div>
                ) : (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {images.map((img, i) => (
                      <div key={i} className="relative group rounded-xl overflow-hidden border border-stone-200 aspect-square bg-stone-100">
                        <img src={img} alt={`Preview ${i}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="absolute top-1 right-1 bg-rose-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition shadow"
                        >
                          ✕
                        </button>
                        {i === 0 && (
                          <span className="absolute bottom-1 left-1 bg-charcoal/80 text-white text-[9px] px-1 rounded">Primary</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Options & Attributes */}
              <div className="border-t border-stone-200 pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-charcoal uppercase tracking-wider">Product Options (Storefront Chips)</label>
                    <p className="text-[11px] text-stone-500">COLOR, SIZE, DENSITY, BASE displayed on the customer product page</p>
                  </div>
                  <button
                    type="button"
                    onClick={syncAttributesFromVariants}
                    className="px-2.5 py-1 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold rounded-lg transition"
                  >
                    ⚡ Sync from Variants
                  </button>
                </div>

                <div className="space-y-3 bg-stone-50/70 p-3.5 rounded-xl border border-stone-200">
                  {['Color', 'Size', 'Density', 'Base'].map(attrKey => {
                    const opts = attributes[attrKey] || [];
                    return (
                      <div key={attrKey} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal">{attrKey}</span>
                          <span className="text-[10px] text-stone-400">{opts.length} options</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {opts.map((opt, oi) => (
                            <span
                              key={oi}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-stone-200 rounded-lg text-xs font-medium text-stone-700 shadow-sm"
                            >
                              <span>{opt}</span>
                              <button
                                type="button"
                                onClick={() => removeAttributeOption(attrKey, opt)}
                                className="text-stone-400 hover:text-rose-600 transition ml-1"
                              >
                                ✕
                              </button>
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              const val = prompt(`Add new ${attrKey} option (e.g. ${attrKey === 'Color' ? 'Dark Brown' : attrKey === 'Size' ? '10x8' : attrKey === 'Density' ? 'Heavy' : 'French Lace'}):`);
                              if (val) addAttributeOption(attrKey, val);
                            }}
                            className="px-2 py-0.5 border border-dashed border-stone-300 hover:border-stone-400 text-stone-500 hover:text-stone-700 text-xs rounded-lg transition"
                          >
                            + Add {attrKey}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Variants Matrix */}
              <div className="border-t border-stone-200 pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="text-xs font-bold text-charcoal uppercase tracking-wider">Variants Matrix</label>
                    <p className="text-[11px] text-stone-500">Sizes, colors, densities and variant-level pricing</p>
                  </div>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold rounded-lg transition"
                  >
                    + Add Variant
                  </button>
                </div>

                <div className="overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold">
                      <tr>
                        <th className="p-2.5">Size</th>
                        <th className="p-2.5">Color</th>
                        <th className="p-2.5">Density</th>
                        <th className="p-2.5">Price (₹)</th>
                        <th className="p-2.5">Sale (₹)</th>
                        <th className="p-2.5">Stock</th>
                        <th className="p-2.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {variants.map((v, i) => (
                        <tr key={i} className="hover:bg-stone-50/50">
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.size || ''}
                              onChange={e => updateVariant(i, 'size', e.target.value)}
                              placeholder="10x7"
                              className="w-20 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.color || ''}
                              onChange={e => updateVariant(i, 'color', e.target.value)}
                              placeholder="Black"
                              className="w-24 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={v.density || ''}
                              onChange={e => updateVariant(i, 'density', e.target.value)}
                              placeholder="Medium"
                              className="w-24 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={v.price_inr}
                              onChange={e => updateVariant(i, 'price_inr', Number(e.target.value))}
                              className="w-20 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={v.sale_price_inr ?? ''}
                              onChange={e => updateVariant(i, 'sale_price_inr', e.target.value ? Number(e.target.value) : null)}
                              placeholder="-"
                              className="w-20 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={v.stock_quantity}
                              onChange={e => updateVariant(i, 'stock_quantity', Number(e.target.value))}
                              className="w-16 px-2 py-1 border border-stone-300 rounded text-xs"
                            />
                          </td>
                          <td className="p-2">
                            <button
                              type="button"
                              onClick={() => removeVariant(i)}
                              className="text-rose-600 hover:text-rose-800 text-xs font-semibold"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </form>
          )}
        </div>

        {/*  */}
        <div className="p-6 border-t border-stone-200 bg-stone-50 flex items-center justify-between sticky bottom-0 z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-stone-300 text-stone-700 rounded-xl text-xs font-semibold hover:bg-stone-100 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-drawer-form"
            disabled={saving}
            className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-bold text-xs rounded-xl shadow transition"
          >
            {saving ? 'Saving Changes...' : 'Save & Sync D1'}
          </button>
        </div>
      </div>
    </div>
  );
}
