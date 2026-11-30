import React, { useState } from 'react';
import { useCartStore } from '../lib/cartStore';

interface VariantSelectorProps {
  product: {
    id: number;
    slug: string;
    name: string;
    price: number;
    salePrice?: number | null;
    image: string;
    attributes: Record<string, string[]>;
    inStock: boolean;
  };
}

export default function VariantSelector({ product }: VariantSelectorProps) {
  const { addItem } = useCartStore();
  const effectivePrice = product.salePrice && product.salePrice < product.price ? product.salePrice : product.price;

  // Set default selected attributes
  const initialSelected: Record<string, string> = {};
  for (const [key, options] of Object.entries(product.attributes)) {
    if (options && options.length > 0) {
      initialSelected[key] = options[0];
    }
  }

  const [selected, setSelected] = useState<Record<string, string>>(initialSelected);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const handleSelect = (attrName: string, option: string) => {
    setSelected(prev => ({ ...prev, [attrName]: option }));
  };

  const handleAddToCart = () => {
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: effectivePrice,
      image: product.image,
      quantity,
      selectedAttributes: selected
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="space-y-6 pt-4 border-t border-stone-200">
      {/* Attribute pickers */}
      {Object.entries(product.attributes).map(([attrName, options]) => {
        if (!options || options.length === 0) return null;
        return (
          <div key={attrName} className="space-y-2">
            <div className="flex justify-between text-xs font-semibold tracking-wider uppercase text-charcoal">
              <span>{attrName}</span>
              <span className="text-primary font-bold">{selected[attrName]}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {options.map((opt) => {
                const isSelected = selected[attrName] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(attrName, opt)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition ${
                      isSelected
                        ? 'border-primary bg-primary/10 text-charcoal font-semibold shadow-sm ring-1 ring-primary'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Quantity & CTA */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center space-x-4">
          <div className="flex items-center border border-stone-300 rounded-lg bg-white">
            <button
              type="button"
              onClick={() => setQuantity(q => Math.max(1, q - 1))}
              className="px-3 py-2 text-stone-600 hover:bg-stone-50 text-sm font-bold"
            >
              -
            </button>
            <span className="px-4 py-2 text-sm font-bold text-charcoal">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity(q => q + 1)}
              className="px-3 py-2 text-stone-600 hover:bg-stone-50 text-sm font-bold"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAddToCart}
            className={`flex-1 py-3.5 px-6 rounded-lg font-bold text-sm shadow-md transition flex items-center justify-center space-x-2 ${
              product.inStock
                ? added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-primary hover:bg-primary-hover text-charcoal hover:shadow-lg'
                : 'bg-stone-300 text-stone-500 cursor-not-allowed'
            }`}
          >
            {added ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Added to Bag!</span>
              </>
            ) : product.inStock ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>Add to Bag • ₹{(effectivePrice * quantity).toLocaleString('en-IN')}</span>
              </>
            ) : (
              <span>Out of Stock</span>
            )}
          </button>
        </div>

        {/* Quick WhatsApp Inquiry */}
        <a
          href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hi Shamim Hair Wig Expert, I'm interested in ${product.name} (SKU: ${product.slug}). Can you share a live video or consultation?`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2.5 px-4 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition"
        >
          <svg className="w-4 h-4 fill-emerald-600" viewBox="0 0 24 24">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
          </svg>
          <span>Consult Specialist on WhatsApp</span>
        </a>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-white border-t border-stone-200 z-30 md:hidden flex items-center justify-between gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] h-16">
        <div className="flex flex-col min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif font-bold text-base text-charcoal truncate">
              ₹{(effectivePrice * quantity).toLocaleString('en-IN')}
            </span>
            {product.salePrice && product.salePrice < product.price && (
              <span className="text-[11px] text-stone-400 line-through">
                ₹{(product.price * quantity).toLocaleString('en-IN')}
              </span>
            )}
          </div>
          <span className="text-[10px] text-emerald-700 font-semibold truncate">Free Insured Delivery</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`https://wa.me/917903817049?text=${encodeURIComponent(`Hi Shamim Hair Wig Expert, I'm interested in ${product.name} (SKU: ${product.slug}). Can you share a consultation?`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 rounded-lg border border-emerald-600 bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0"
            title="WhatsApp Enquiry"
            aria-label="WhatsApp Enquiry"
          >
            <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z"/>
            </svg>
          </a>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleAddToCart}
            className={`px-4 py-2.5 rounded-lg font-bold text-xs shadow-md transition flex items-center justify-center space-x-1.5 whitespace-nowrap ${
              product.inStock
                ? added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-primary hover:bg-primary-hover text-charcoal'
                : 'bg-stone-300 text-stone-500 cursor-not-allowed'
            }`}
          >
            {added ? (
              <span>Added!</span>
            ) : product.inStock ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>Add to Bag</span>
              </>
            ) : (
              <span>Out of Stock</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
