"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type FavoritesState = {
  ids: string[];
  toggle: (productId: string) => void;
  remove: (productId: string) => void;
};

export const useFavorites = create<FavoritesState>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [id, ...s.ids] })),
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
    }),
    {
      name: "amira_favorites",
      version: 2,
      // v1 stored slugs; v2 stores product UUIDs.
      migrate: () => ({ ids: [] }) as unknown as FavoritesState,
    },
  ),
);
