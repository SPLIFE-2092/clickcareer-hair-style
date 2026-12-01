import React, { useState, useMemo } from 'react';
import WishlistButton from './WishlistButton';

export interface ProductItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  category_slug: string;
  all_category_slugs: string[];
  department: string;
  base_type: string;
  base_construction: string;
  price_inr: number;
  sale_price_inr: number | null;
  short_description: string;
  images: string[];
  attributes: Record<string, string[]>;
  average_rating: number;
  review_count: number;
  is_featured: number;
}

interface CategoryFilterCatalogProps {
  initialProducts: ProductItem[];
  categorySlug: string;
  categoryName: string;
  categoryHeading: string;
  categoryShortDesc: string;
  parentName: string;
  availableFilters: string[];
  educationalGuide?: {
    title: string;
    description: string;
    points: { title: string; desc: string }[];
  };
}

export default function CategoryFilterCatalog({
  initialProducts,
  categorySlug,
  categoryName,
  categoryHeading,
  categoryShortDesc,
  parentName,
  availableFilters,
  educationalGuide
}: CategoryFilterCatalogProps) {
  // Filter states with URL search parameters hydration
  const [selectedColors, setSelectedColors] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('color');
      return p ? p.split(',').map(s => s.trim()).filter(Boolean) : [];
    }
    return [];
  });

  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('size');
      return p ? p.split(',').map(s => s.trim()).filter(Boolean) : [];
    }
    return [];
  });

  const [selectedBases, setSelectedBases] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('base_type');
      return p ? p.split(',').map(s => s.trim()).filter(Boolean) : [];
    }
    return [];
  });

  const [selectedRating, setSelectedRating] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('rating');
      return p ? parseInt(p, 10) || 0 : 0;
    }
    return 0;
  });

  const [maxPrice, setMaxPrice] = useState<number>(() => {
    const highest = initialProducts.reduce((max, p) => Math.max(max, p.sale_price_inr || p.price_inr), 0);
    const defaultMax = highest > 0 ? highest : 35000;
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('max_price');
      if (p) {
        const parsed = parseInt(p, 10);
        if (!isNaN(parsed) && parsed > 0) return Math.min(parsed, defaultMax);
      }
    }
    return defaultMax;
  });

  const [sortBy, setSortBy] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('sort') || 'popularity';
    }
    return 'popularity';
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);

  // Extract distinct filter options present in current product set
  const filterOptions = useMemo(() => {
    const colors = new Set<string>();
    const sizes = new Set<string>();
    const bases = new Set<string>();
    let highestPrice = 0;
    let lowestPrice = Infinity;

    for (const p of initialProducts) {
      // Colors
      const pColors = p.attributes['Color'] || [];
      pColors.forEach(c => colors.add(c));

      // Sizes
      const pSizes = p.attributes['Size'] || [];
      pSizes.forEach(s => sizes.add(s));

      // Base types / constructions
      if (p.base_construction) bases.add(p.base_construction);

      const price = p.sale_price_inr || p.price_inr;
      if (price > highestPrice) highestPrice = price;
      if (price < lowestPrice) lowestPrice = price;
    }

    return {
      colors: Array.from(colors).sort(),
      sizes: Array.from(sizes).sort(),
      bases: Array.from(bases).sort(),
      minPrice: lowestPrice === Infinity ? 0 : lowestPrice,
      maxPrice: highestPrice === 0 ? 35000 : highestPrice
    };
  }, [initialProducts]);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return initialProducts.filter(p => {
      const price = p.sale_price_inr || p.price_inr;
      if (price > maxPrice) return false;

      if (selectedRating > 0 && p.average_rating < selectedRating) {
        return false;
      }

      if (selectedColors.length > 0) {
        const pColors = (p.attributes['Color'] || []).map(c => c.toLowerCase());
        const hasColor = selectedColors.some(sc => pColors.includes(sc.toLowerCase()));
        if (!hasColor) return false;
      }

      if (selectedSizes.length > 0) {
        const pSizes = (p.attributes['Size'] || []).map(s => s.toLowerCase());
        const hasSize = selectedSizes.some(ss => pSizes.includes(ss.toLowerCase()));
        if (!hasSize) return false;
      }

      if (selectedBases.length > 0) {
        const pBase = (p.base_construction || '').toLowerCase();
        const hasBase = selectedBases.some(sb => pBase === sb.toLowerCase());
        if (!hasBase) return false;
      }

      return true;
    }).sort((a, b) => {
      const priceA = a.sale_price_inr || a.price_inr;
      const priceB = b.sale_price_inr || b.price_inr;

      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'rating') return (b.average_rating || 0) - (a.average_rating || 0);
      if (sortBy === 'newest') return b.id - a.id;
      // Default: popularity / featured
      return (b.review_count || 0) * 10 + (b.is_featured ? 5 : 0) - ((a.review_count || 0) * 10 + (a.is_featured ? 5 : 0));
    });
  }, [initialProducts, selectedColors, selectedSizes, selectedBases, selectedRating, maxPrice, sortBy]);

  const activeFilterCount = selectedColors.length + selectedSizes.length + selectedBases.length + (selectedRating > 0 ? 1 : 0) + (maxPrice < filterOptions.maxPrice ? 1 : 0);

  const resetFilters = () => {
    setSelectedColors([]);
    setSelectedSizes([]);
    setSelectedBases([]);
    setSelectedRating(0);
    setMaxPrice(filterOptions.maxPrice);
    setSortBy('popularity');
  };

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    if (list.includes(item)) {
      setList(list.filter(x => x !== item));
    } else {
      setList([...list, item]);
    }
  };

  return (
    <div className="space-y-8">
      {/* Category Header & Introduction - Clean Compact Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/90 shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal tracking-tight">
              Hair Patches, Wigs & Accessories
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-xs text-stone-600">
              {filteredProducts.length} Systems
            </span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Discovery Workspace: 240px Filter Sidebar (w-60) + Responsive Product Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Sidebar Filters: Set to w-60 (240px) */}
        <aside className="hidden lg:block w-60 shrink-0 space-y-6 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm sticky top-24">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <h2 className="font-serif font-bold text-lg text-charcoal flex items-center gap-2">
              <svg className="w-4 h-4 text-primary-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              Filter System
            </h2>
            {activeFilterCount > 0 && (
              <button
                onClick={resetFilters}
                className="text-xs text-primary-dark font-bold hover:underline"
              >
                Reset ({activeFilterCount})
              </button>
            )}
          </div>

          {/* Hair Color Filter */}
          {availableFilters.includes('color') && filterOptions.colors.length > 0 && (
            <div className="space-y-3 pb-5 border-b border-stone-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal">Hair Colour</h3>
              <div className="flex flex-wrap gap-1.5">
                {filterOptions.colors.map(col => {
                  const isChecked = selectedColors.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleItem(selectedColors, setSelectedColors, col)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        isChecked
                          ? 'bg-charcoal text-white ring-1 ring-charcoal'
                          : 'bg-stone-50 text-stone-700 border border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Base Size Filter */}
          {availableFilters.includes('size') && filterOptions.sizes.length > 0 && (
            <div className="space-y-3 pb-5 border-b border-stone-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal">Base Dimensions (Inches)</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {filterOptions.sizes.map(sz => {
                  const isChecked = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleItem(selectedSizes, setSelectedSizes, sz)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-center transition ${
                        isChecked
                          ? 'bg-charcoal text-white ring-1 ring-charcoal'
                          : 'bg-stone-50 text-stone-700 border border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Price Range Filter */}
          {availableFilters.includes('price') && (
            <div className="space-y-3 pb-5 border-b border-stone-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-charcoal">Max Budget</span>
                <span className="font-bold text-charcoal">₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={filterOptions.minPrice}
                max={filterOptions.maxPrice}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-charcoal cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-stone-400">
                <span>₹{filterOptions.minPrice.toLocaleString('en-IN')}</span>
                <span>₹{filterOptions.maxPrice.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* Rating Filter */}
          {availableFilters.includes('rating') && (
            <div className="space-y-2 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-charcoal">Customer Reviews</h3>
              <div className="space-y-1">
                {[4, 3].map(rating => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setSelectedRating(selectedRating === rating ? 0 : rating)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition ${
                      selectedRating === rating ? 'bg-primary/20 font-bold text-charcoal' : 'text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <span className="flex items-center gap-1 text-amber-500">
                      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
                      <span className="text-stone-700 ml-1 font-normal">& up</span>
                    </span>
                    {selectedRating === rating && <span className="text-[10px] text-primary-dark">✓</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Section: Controls Bar & Product Grid */}
        <div className="flex-1 w-full min-w-0 space-y-4">
          {/* Top Controls: Mobile Filter Button & Right-Aligned Sort Dropdown */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              className="lg:hidden px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-charcoal font-bold text-xs rounded-xl flex items-center gap-2 border border-stone-200"
            >
              <svg className="w-3.5 h-3.5 text-primary-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 ml-auto">
              <label htmlFor="sort-select" className="text-xs text-stone-500 whitespace-nowrap">
                Sort by:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs font-semibold bg-white border border-stone-200 rounded-lg px-2.5 py-1.5 text-charcoal focus:ring-primary focus:border-primary shadow-2xs"
              >
                <option value="popularity">Popularity / Verified Reviews</option>
                <option value="rating">Highest Customer Rating</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Latest Systems</option>
              </select>
            </div>
          </div>

          {/* Active Filter Pills */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-stone-600">Active filters:</span>
              {selectedBases.map(b => (
                <button
                  key={b}
                  onClick={() => toggleItem(selectedBases, setSelectedBases, b)}
                  className="px-2.5 py-1 bg-charcoal text-white rounded-full flex items-center gap-1.5 hover:bg-stone-800 transition"
                >
                  {b} <span>×</span>
                </button>
              ))}
              {selectedColors.map(c => (
                <button
                  key={c}
                  onClick={() => toggleItem(selectedColors, setSelectedColors, c)}
                  className="px-2.5 py-1 bg-charcoal text-white rounded-full flex items-center gap-1.5 hover:bg-stone-800 transition"
                >
                  {c} <span>×</span>
                </button>
              ))}
              {selectedSizes.map(s => (
                <button
                  key={s}
                  onClick={() => toggleItem(selectedSizes, setSelectedSizes, s)}
                  className="px-2.5 py-1 bg-charcoal text-white rounded-full flex items-center gap-1.5 hover:bg-stone-800 transition"
                >
                  Size: {s} <span>×</span>
                </button>
              ))}
              {selectedRating > 0 && (
                <button
                  onClick={() => setSelectedRating(0)}
                  className="px-2.5 py-1 bg-charcoal text-white rounded-full flex items-center gap-1.5 hover:bg-stone-800 transition"
                >
                  {selectedRating}★ &amp; up <span>×</span>
                </button>
              )}
              {maxPrice < filterOptions.maxPrice && (
                <button
                  onClick={() => setMaxPrice(filterOptions.maxPrice)}
                  className="px-2.5 py-1 bg-charcoal text-white rounded-full flex items-center gap-1.5 hover:bg-stone-800 transition"
                >
                  Under ₹{maxPrice.toLocaleString('en-IN')} <span>×</span>
                </button>
              )}
              <button
                onClick={resetFilters}
                className="text-primary-dark font-bold hover:underline ml-2"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 space-y-4">
              <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto text-stone-400">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="font-serif text-xl font-bold text-charcoal">No products match your filters</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Try widening your price range or clearing color and size selections to see available systems.
              </p>
              <button
                onClick={resetFilters}
                className="px-6 py-2.5 bg-primary text-charcoal font-bold text-xs rounded-xl shadow-sm hover:opacity-95"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map(product => {
                const currentPrice = product.sale_price_inr || product.price_inr;
                const discount = product.sale_price_inr && product.price_inr > product.sale_price_inr
                  ? Math.round(((product.price_inr - product.sale_price_inr) / product.price_inr) * 100)
                  : 0;

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group min-w-0"
                  >
                    {/* Strict Aspect-Square Wrapper with Stone Background & Fallback */}
                    <div className="relative aspect-square w-full bg-stone-100 rounded-t-xl overflow-hidden shrink-0">
                      <a href={`/products/${product.slug}`} className="block w-full h-full">
                        <img
                          src={product.images[0] || '/images/placeholder.svg'}
                          alt={product.name}
                          width="400"
                          height="400"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (target.src !== window.location.origin + '/images/placeholder.svg') {
                              target.src = '/images/placeholder.svg';
                            }
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      </a>

                      {/* Explicit Category Tag Badge */}
                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-charcoal/85 text-white backdrop-blur text-[9px] font-semibold rounded uppercase tracking-wider">
                        {product.base_construction || product.base_type}
                      </span>

                      {/* Top Right: Wishlist Like Button & Discount */}
                      <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                        {discount > 0 && (
                          <span className="px-1.5 py-0.5 bg-primary text-charcoal font-bold text-[9px] rounded shadow-xs">
                            {discount}% OFF
                          </span>
                        )}
                        <WishlistButton
                          productId={product.id}
                          productName={product.name}
                          className="w-7 h-7 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-stone-600 hover:text-red-500 shadow-sm transition"
                        />
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-2 sm:p-2.5 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        {/* Parent Category & Rating Row */}
                        <div className="flex items-center justify-between text-[9px] text-stone-500">
                          <span className="font-medium text-stone-500 truncate max-w-[90px]">
                            {product.category}
                          </span>
                          {product.average_rating > 0 ? (
                            <span className="flex items-center gap-0.5 font-bold text-charcoal">
                              <span className="text-amber-500 text-[10px]">★</span>
                              {product.average_rating.toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-stone-600">Verified</span>
                          )}
                        </div>

                        {/* Title */}
                        <h3 className="font-serif font-bold text-charcoal text-xs line-clamp-2 mt-0.5 group-hover:text-[#8A6218] transition leading-tight">
                          <a href={`/products/${product.slug}`}>{product.name}</a>
                        </h3>
                      </div>

                      {/* Price & CTA Button */}
                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1">
                        <div>
                          <div className="flex items-baseline gap-1">
                            <span className="font-serif font-bold text-charcoal text-sm">
                              ₹{currentPrice.toLocaleString('en-IN')}
                            </span>
                            {product.sale_price_inr && product.price_inr > product.sale_price_inr && (
                              <span className="text-[10px] text-stone-600 line-through">
                                ₹{product.price_inr.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                          <span className="text-[8px] text-emerald-700 font-medium block">Insured Shipping</span>
                        </div>

                        <a
                          href={`/products/${product.slug}`}
                          className="px-3 py-2 min-h-[36px] inline-flex items-center justify-center bg-charcoal text-white text-xs font-bold rounded hover:bg-stone-800 transition whitespace-nowrap shadow-xs"
                        >
                          View
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filter Drawer */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                <h3 className="font-serif font-bold text-lg text-charcoal">Filters</h3>
                <button
                  onClick={() => setIsMobileDrawerOpen(false)}
                  className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-charcoal font-bold text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Hair Color Filter */}
              {availableFilters.includes('color') && filterOptions.colors.length > 0 && (
                <div className="space-y-2 pb-4 border-b border-stone-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">Hair Colour</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {filterOptions.colors.map(col => {
                      const isChecked = selectedColors.includes(col);
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => toggleItem(selectedColors, setSelectedColors, col)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                            isChecked ? 'bg-charcoal text-white' : 'bg-stone-50 border border-stone-200 text-stone-700'
                          }`}
                        >
                          {col}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Base Size Filter */}
              {availableFilters.includes('size') && filterOptions.sizes.length > 0 && (
                <div className="space-y-2 pb-4 border-b border-stone-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal">Base Size</h4>
                  <div className="grid grid-cols-2 gap-1.5">
                    {filterOptions.sizes.map(sz => {
                      const isChecked = selectedSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleItem(selectedSizes, setSelectedSizes, sz)}
                          className={`px-2 py-1 rounded-lg text-xs font-medium text-center ${
                            isChecked ? 'bg-charcoal text-white' : 'bg-stone-50 border border-stone-200 text-stone-700'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Price Filter */}
              {availableFilters.includes('price') && (
                <div className="space-y-2 pb-4 border-b border-stone-100">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Max Budget</span>
                    <span>₹{maxPrice.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min={filterOptions.minPrice}
                    max={filterOptions.maxPrice}
                    step={500}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-charcoal"
                  />
                </div>
              )}
            </div>

            {/* Apply Button */}
            <div className="pt-4 border-t border-stone-100 space-y-2">
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="w-full py-3 bg-charcoal text-white text-xs font-bold rounded-xl"
              >
                Apply Filters ({filteredProducts.length} Results)
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2 text-stone-500 hover:text-charcoal text-xs font-bold"
              >
                Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
