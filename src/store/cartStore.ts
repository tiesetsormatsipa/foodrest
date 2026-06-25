'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, CartItemVariant, CartItemAddon } from '@/types';

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface CartStore {
  items: CartItem[];
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantSlug: string | null;
  couponCode?: string;
  discountAmount?: number;

  // Actions
  addItem: (item: Omit<CartItem, 'id' | 'lineTotal'>) => { success: boolean; conflict: boolean };
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  clearAndAddItem: (item: Omit<CartItem, 'id' | 'lineTotal'>) => void;
  applyCoupon: (code: string, discount: number) => void;
  removeCoupon: () => void;

  // Computed (derived in component, but helpers here)
  getSubtotal: () => number;
  getTotalItems: () => number;
  getItemCount: () => number;
  isEmpty: () => boolean;
}

function calcLineTotal(item: Omit<CartItem, 'id' | 'lineTotal'>): number {
  const variantAdjust = item.variants.reduce((sum, v) => sum + v.priceAdjust, 0);
  const addonTotal = item.addons.reduce((sum, a) => sum + a.price, 0);
  return (item.price + variantAdjust + addonTotal) * item.quantity;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      restaurantId: null,
      restaurantName: null,
      restaurantSlug: null,
      couponCode: undefined,
      discountAmount: undefined,

      addItem: (itemData) => {
        const { restaurantId, items } = get();

        // Check if cart belongs to a different restaurant
        if (restaurantId && restaurantId !== itemData.restaurantId) {
          return { success: false, conflict: true };
        }

        const lineTotal = calcLineTotal(itemData);
        const newItem: CartItem = { ...itemData, id: generateId(), lineTotal };

        // Check if identical item already exists (same menuItemId, variants, addons)
        const existingIndex = items.findIndex(
          (i) =>
            i.menuItemId === itemData.menuItemId &&
            JSON.stringify(i.variants) === JSON.stringify(itemData.variants) &&
            JSON.stringify(i.addons) === JSON.stringify(itemData.addons)
        );

        if (existingIndex >= 0) {
          const updated = [...items];
          const existing = updated[existingIndex];
          const newQty = existing.quantity + itemData.quantity;
          updated[existingIndex] = { ...existing, quantity: newQty, lineTotal: calcLineTotal({ ...existing, quantity: newQty }) };
          set({ items: updated });
        } else {
          set({
            items: [...items, newItem],
            restaurantId: itemData.restaurantId,
            restaurantName: itemData.restaurantName,
            restaurantSlug: itemData.restaurantSlug,
          });
        }

        return { success: true, conflict: false };
      },

      removeItem: (id) => {
        const items = get().items.filter((i) => i.id !== id);
        if (items.length === 0) {
          set({ items: [], restaurantId: null, restaurantName: null, restaurantSlug: null, couponCode: undefined, discountAmount: undefined });
        } else {
          set({ items });
        }
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        const items = get().items.map((i) =>
          i.id === id ? { ...i, quantity, lineTotal: calcLineTotal({ ...i, quantity }) } : i
        );
        set({ items });
      },

      clearCart: () => {
        set({ items: [], restaurantId: null, restaurantName: null, restaurantSlug: null, couponCode: undefined, discountAmount: undefined });
      },

      clearAndAddItem: (itemData) => {
        const lineTotal = calcLineTotal(itemData);
        const newItem: CartItem = { ...itemData, id: generateId(), lineTotal };
        set({
          items: [newItem],
          restaurantId: itemData.restaurantId,
          restaurantName: itemData.restaurantName,
          restaurantSlug: itemData.restaurantSlug,
          couponCode: undefined,
          discountAmount: undefined,
        });
      },

      applyCoupon: (code, discount) => {
        set({ couponCode: code, discountAmount: discount });
      },

      removeCoupon: () => {
        set({ couponCode: undefined, discountAmount: undefined });
      },

      getSubtotal: () => get().items.reduce((sum, i) => sum + i.lineTotal, 0),
      getTotalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      getItemCount: () => get().items.length,
      isEmpty: () => get().items.length === 0,
    }),
    {
      name: 'foodrest-cart',
      partialize: (state) => ({
        items: state.items,
        restaurantId: state.restaurantId,
        restaurantName: state.restaurantName,
        restaurantSlug: state.restaurantSlug,
        couponCode: state.couponCode,
        discountAmount: state.discountAmount,
      }),
    }
  )
);
