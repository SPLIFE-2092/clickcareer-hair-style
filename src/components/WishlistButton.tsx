import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';

interface WishlistButtonProps {
  productId: number;
  productName?: string;
  className?: string;
}

export default function WishlistButton({ productId, productName, className = '' }: WishlistButtonProps) {
  const [inWishlist, setInWishlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check initial wishlist status
    fetch('/api/customer/me')
      .then(res => res.json())
      .then(data => {
        if (data.authenticated) {
          setIsLoggedIn(true);
          fetch('/api/customer/wishlist')
            .then(res => res.json())
            .then(wData => {
              if (wData.success && Array.isArray(wData.items)) {
                const found = wData.items.some((i: any) => i.product_id === productId);
                setInWishlist(found);
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [productId]);

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isLoggedIn) {
      if (confirm('Please sign in to save products to your personal wishlist.')) {
        window.location.href = `/account/login?return_to=${encodeURIComponent(window.location.pathname)}`;
      }
      return;
    }

    setLoading(true);
    try {
      if (inWishlist) {
        const res = await fetch(`/api/customer/wishlist/${productId}`, { method: 'DELETE' });
        if (res.ok) setInWishlist(false);
      } else {
        const res = await fetch('/api/customer/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: productId })
        });
        if (res.ok) setInWishlist(true);
      }
    } catch (err) {
      console.error('Wishlist toggle error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleWishlist}
      disabled={loading}
      className={`p-2 rounded-full transition shadow-sm flex items-center justify-center ${
        inWishlist
          ? 'bg-red-50 text-red-600 hover:bg-red-100'
          : 'bg-white/90 text-stone-400 hover:text-red-500 hover:bg-white'
      } ${className}`}
      title={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
      aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
    >
      <Heart className={`w-4 h-4 ${inWishlist ? 'fill-red-500 text-red-500' : ''}`} />
    </button>
  );
}
