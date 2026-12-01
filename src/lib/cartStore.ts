import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CartItem {
  id: number;
  slug: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  selectedAttributes: {
    size?: string;
    color?: string;
    density?: string;
    [key: string]: string | undefined;
  };
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string | null;
  discountAmount: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (id: number, attributesKey: string) => void;
  updateQuantity: (id: number, attributesKey: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string, discount: number) => void;
  removeCoupon: () => void;
  subtotal: () => number;
  total: () => number;
}

export function getAttributesKey(attrs: Record<string, string | undefined>): string {
  return Object.keys(attrs)
    .sort()
    .map(k => `${k}:${attrs[k] || ''}`)
    .join('|');
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      couponCode: null,
      discountAmount: 0,
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set(state => ({ isOpen: !state.isOpen })),
      addItem: (item) => {
        const qty = item.quantity || 1;
        const currentItems = get().items;
        const itemKey = getAttributesKey(item.selectedAttributes);
        const existingIndex = currentItems.findIndex(
          i => i.id === item.id && getAttributesKey(i.selectedAttributes) === itemKey
        );

        if (existingIndex > -1) {
          const updated = [...currentItems];
          updated[existingIndex].quantity += qty;
          set({ items: updated, isOpen: true });
        } else {
          set({
            items: [...currentItems, { ...item, quantity: qty }],
            isOpen: true
          });
        }
      },
      removeItem: (id, attributesKey) => {
        set({
          items: get().items.filter(
            i => !(i.id === id && getAttributesKey(i.selectedAttributes) === attributesKey)
          )
        });
      },
      updateQuantity: (id, attributesKey, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id, attributesKey);
          return;
        }
        set({
          items: get().items.map(i => {
            if (i.id === id && getAttributesKey(i.selectedAttributes) === attributesKey) {
              return { ...i, quantity };
            }
            return i;
          })
        });
      },
      clearCart: () => set({ items: [], couponCode: null, discountAmount: 0 }),
      applyCoupon: (code, discount) => set({ couponCode: code, discountAmount: discount }),
      removeCoupon: () => set({ couponCode: null, discountAmount: 0 }),
      subtotal: () => {
        return get().items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      },
      total: () => {
        const sub = get().subtotal();
        const disc = get().discountAmount;
        return Math.max(0, sub - disc);
      }
    }),
    {
      name: 'studio-cart-storage',
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? localStorage : {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      }))
    }
  )
);
