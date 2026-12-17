"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";

type UiState = {
  cartOpen: boolean;
  favoritesOpen: boolean;
  quickAddSlug: string | null;
  sizeGuideOpen: boolean;
  sizeGuide: { available: string[]; onPick?: (size: string) => void } | null;
  openCart: () => void;
  openFavorites: () => void;
  openQuickAdd: (slug: string) => void;
  openSizeGuide: (available: string[], onPick?: (size: string) => void) => void;
  closeAll: () => void;
  close: (key: "cartOpen" | "favoritesOpen" | "sizeGuideOpen" | "quickAdd") => void;
};

export const useUi = create<UiState>()((set) => ({
  cartOpen: false,
  favoritesOpen: false,
  quickAddSlug: null,
  sizeGuideOpen: false,
  sizeGuide: null,
  openCart: () => set({ cartOpen: true, favoritesOpen: false, quickAddSlug: null }),
  openFavorites: () => set({ favoritesOpen: true, cartOpen: false }),
  openQuickAdd: (slug) => set({ quickAddSlug: slug, favoritesOpen: false }),
  openSizeGuide: (available, onPick) => set({ sizeGuideOpen: true, sizeGuide: { available, onPick } }),
  closeAll: () => set({ cartOpen: false, favoritesOpen: false, quickAddSlug: null, sizeGuideOpen: false }),
  close: (key) => set(key === "quickAdd" ? { quickAddSlug: null } : { [key]: false }),
}));

const noop = () => () => {};
/** true only after hydration: guards values read from localStorage-persisted stores. */
export function useMounted() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
