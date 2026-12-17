"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine } from "./cart";

export type CheckoutForm = { name: string; phone: string; address: string; note: string };
export const EMPTY_FORM: CheckoutForm = { name: "", phone: "", address: "", note: "" };

/** The latest invoice issued but not yet confirmed by the merchant (sent or not on WhatsApp). */
export type PendingDraft = {
  order_code: string;
  customer_token: string;
  whatsapp_url: string;
  items: CartLine[];
  customer: CheckoutForm;
  total: number;
  created_at: number;
};

export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

type DraftState = {
  draft: PendingDraft | null;
  /** Bar dismissed for this draft (the post-checkout screen still offers it). */
  hidden: boolean;
  /** Invoice the next checkout replaces (set by "Edit order"). */
  replaces: string | null;
  /** Checkout form (not persisted; restored from the draft on edit). */
  form: CheckoutForm;
  /** Post-checkout screen showing inside the cart sheet (not persisted). */
  placedOpen: boolean;
  setDraft: (d: PendingDraft) => void;
  clearDraft: () => void;
  hide: () => void;
  setReplaces: (code: string | null) => void;
  setForm: (f: CheckoutForm) => void;
  setPlacedOpen: (v: boolean) => void;
};

export const useDraft = create<DraftState>()(
  persist(
    (set) => ({
      draft: null,
      hidden: false,
      replaces: null,
      form: EMPTY_FORM,
      placedOpen: false,
      setDraft: (draft) => set({ draft, hidden: false }),
      clearDraft: () => set({ draft: null, hidden: false, placedOpen: false }),
      hide: () => set({ hidden: true }),
      setReplaces: (replaces) => set({ replaces }),
      setForm: (form) => set({ form }),
      setPlacedOpen: (placedOpen) => set({ placedOpen }),
    }),
    {
      name: "amira_pending_draft",
      version: 1,
      partialize: (s) => ({ draft: s.draft, hidden: s.hidden, replaces: s.replaces }),
      // Expired drafts are dropped on load.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DraftState>;
        const fresh = p.draft && Date.now() - p.draft.created_at < DRAFT_TTL_MS;
        return { ...current, ...p, draft: fresh ? p.draft! : null, hidden: fresh ? !!p.hidden : false };
      },
    },
  ),
);

export const isActiveDraft = (d: PendingDraft | null): d is PendingDraft => !!d && Date.now() - d.created_at < DRAFT_TTL_MS;
