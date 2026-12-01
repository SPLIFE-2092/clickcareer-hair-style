import React, { useEffect, useState } from 'react';
import { useCartStore } from '../lib/cartStore';

export default function CartButton() {
  const { items, openCart } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalCount = mounted ? items.reduce((sum, item) => sum + item.quantity, 0) : 0;

  return (
    <button
      onClick={openCart}
      className="relative min-w-[40px] min-h-[40px] p-2 text-charcoal hover:bg-black/10 transition rounded-full flex items-center justify-center"
      aria-label="Open Shopping Bag"
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
      {totalCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-primary text-charcoal text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
          {totalCount}
        </span>
      )}
    </button>
  );
}
