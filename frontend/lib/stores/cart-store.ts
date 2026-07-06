"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/lib/types";

interface CartState {
  items: CartItem[];
  couponCode?: string;
  isDrawerOpen: boolean;
  addItem: (item: CartItem) => void;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  setCouponCode: (code?: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: undefined,
      isDrawerOpen: false,
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find(
            (line) => line.variantId === item.variantId,
          );
          const nextQuantity = (existing?.quantity ?? 0) + item.quantity;

          if (nextQuantity <= 0) {
            return { isDrawerOpen: true };
          }

          if (existing) {
            return {
              isDrawerOpen: true,
              items: state.items.map((line) =>
                line.variantId === item.variantId
                  ? { ...line, quantity: nextQuantity }
                  : line,
              ),
            };
          }

          return {
            isDrawerOpen: true,
            items: [...state.items, { ...item, quantity: nextQuantity }],
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((item) => item.variantId !== variantId),
        })),
      updateQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.variantId === variantId ? { ...item, quantity } : item,
            )
            .filter((item) => item.quantity > 0),
        })),
      clearCart: () =>
        set({ items: [], couponCode: undefined, isDrawerOpen: false }),
      setCouponCode: (code) => set({ couponCode: code }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
    }),
    {
      name: "zaki-cart-v1",
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
      }),
    },
  ),
);
