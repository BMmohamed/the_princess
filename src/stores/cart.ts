"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Cart lines carry IDs only. Prices are always looked up (and later recomputed server-side). */
export type CartLine = {
  variantId: string;
  productId: string;
  quantity: number;
};

type CartState = {
  lines: CartLine[];
  add: (productId: string, variantId: string, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  replaceAll: (lines: CartLine[]) => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (productId, variantId, quantity = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.variantId === variantId);
          if (existing) {
            return {
              lines: s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(99, l.quantity + quantity) } : l)),
            };
          }
          return { lines: [...s.lines, { productId, variantId, quantity }] };
        }),
      setQuantity: (variantId, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((l) => l.variantId !== variantId)
              : s.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(99, quantity) } : l)),
        })),
      remove: (variantId) => set((s) => ({ lines: s.lines.filter((l) => l.variantId !== variantId) })),
      clear: () => set({ lines: [] }),
      replaceAll: (lines) => set({ lines: lines.map((l) => ({ ...l })) }),
    }),
    {
      name: "amira_cart",
      version: 2,
      // v1 carts used sample slug-based IDs; they cannot map to database variants.
      migrate: () => ({ lines: [] }) as unknown as CartState,
    },
  ),
);
