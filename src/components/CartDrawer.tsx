import React, { useEffect, useState } from 'react';
import { useCartStore, getAttributesKey } from '../lib/cartStore';

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, discountAmount, total, couponCode, removeCoupon } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-charcoal/60 backdrop-blur-sm transition-opacity"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
          {/* Header */}
          <div className="px-5 py-4 sm:p-6 border-b border-stone-200 flex items-center justify-between bg-ivory">
            <div className="flex items-center space-x-2">
              <span className="font-serif text-lg sm:text-xl font-bold text-charcoal">Your Shopping Bag</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/20 text-charcoal">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            </div>
            <button 
              onClick={closeCart}
              className="w-11 h-11 flex items-center justify-center text-stone-500 hover:text-charcoal rounded-full hover:bg-stone-200/60 active:scale-95 transition shrink-0"
              aria-label="Close cart"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {items.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-medium text-charcoal">Your bag is empty</h3>
                <p className="text-sm text-stone-500 max-w-xs mx-auto">
                  Explore our luxury human hair patches, toppers, and maintenance essentials.
                </p>
                <button
                  onClick={closeCart}
                  className="mt-4 px-6 py-2.5 bg-primary hover:bg-primary-hover text-charcoal font-semibold text-sm rounded-lg transition"
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              items.map((item) => {
                const attrKey = getAttributesKey(item.selectedAttributes);
                return (
                  <div key={`${item.id}-${attrKey}`} className="flex space-x-4 border-b border-stone-100 pb-4">
                    <img 
                      src={item.image || '/images/placeholder.webp'} 
                      alt={item.name} 
                      width="80"
                      height="80"
                      decoding="async"
                      className="w-20 h-20 object-cover rounded-lg bg-stone-100 border border-stone-200"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-charcoal truncate">{item.name}</h4>
                      <div className="text-xs text-stone-500 mt-1 space-y-0.5">
                        {item.selectedAttributes.size && <div>Size: <span className="font-medium text-charcoal">{item.selectedAttributes.size}</span></div>}
                        {item.selectedAttributes.color && <div>Color: <span className="font-medium text-charcoal">{item.selectedAttributes.color}</span></div>}
                        {item.selectedAttributes.density && <div>Density: <span className="font-medium text-charcoal">{item.selectedAttributes.density}</span></div>}
                      </div>
                      <div className="text-sm font-bold text-charcoal mt-2">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-3">
                        <div className="flex items-center gap-1 border border-stone-300 rounded-lg">
                          <button 
                            type="button"
                            onClick={() => updateQuantity(item.id, attrKey, item.quantity - 1)}
                            className="w-9 h-9 flex items-center justify-center text-stone-700 hover:bg-stone-100 text-sm rounded-l-lg"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="px-2 py-1 text-xs font-semibold text-charcoal">{item.quantity}</span>
                          <button 
                            type="button"
                            onClick={() => updateQuantity(item.id, attrKey, item.quantity + 1)}
                            className="w-9 h-9 flex items-center justify-center text-stone-700 hover:bg-stone-100 text-sm rounded-r-lg"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button 
                          type="button"
                          onClick={() => removeItem(item.id, attrKey)}
                          className="min-h-[36px] px-2 text-xs text-red-600 hover:text-red-800 underline font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="p-6 border-t border-stone-200 bg-ivory space-y-4">
              {couponCode && (
                <div className="flex items-center justify-between text-xs bg-emerald-50 text-emerald-800 p-2.5 rounded-lg border border-emerald-200">
                  <div className="flex items-center space-x-1.5">
                    <span>Coupon <strong>{couponCode}</strong> applied</span>
                  </div>
                  <button onClick={removeCoupon} className="text-xs text-red-600 underline font-medium">Remove</button>
                </div>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal().toLocaleString('en-IN')}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount</span>
                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-600">
                  <span>Shipping & GST</span>
                  <span className="text-emerald-700 font-medium">Included</span>
                </div>
                <div className="flex justify-between text-base font-bold text-charcoal pt-2 border-t border-stone-200">
                  <span>Total Amount</span>
                  <span className="text-primary font-serif text-lg">₹{total().toLocaleString('en-IN')}</span>
                </div>
              </div>

              <a
                href="/checkout"
                onClick={closeCart}
                className="block w-full text-center py-3.5 px-4 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-lg shadow-md hover:shadow-lg transition duration-200"
              >
                Proceed to Checkout
              </a>
              <p className="text-center text-xs text-stone-500">
                Direct UPI & WhatsApp Confirmation • 100% Secure
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
