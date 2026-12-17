"use client";

import { create } from "zustand";

export const useSearch = create<{ query: string; setQuery: (q: string) => void }>()((set) => ({
  query: "",
  setQuery: (query) => set({ query }),
}));
