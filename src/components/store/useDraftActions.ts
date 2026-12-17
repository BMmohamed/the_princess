"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { useCart } from "@/stores/cart";
import { useDraft, type PendingDraft } from "@/stores/draft";
import { useUi } from "@/stores/ui";

type CancelResult = "cancelled" | "already_processed" | "gone" | "error";

export type DraftNotice = { kind: "processed" | "cancelled" | "error"; code: string; text: string; chatUrl?: string };

async function cancelOnServer(d: PendingDraft): Promise<CancelResult> {
  try {
    const res = await fetch("/api/orders/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_code: d.order_code, customer_token: d.customer_token }),
    });
    if (res.status === 404) return "gone";
    if (!res.ok) return "error";
    const data = (await res.json().catch(() => ({}))) as { status?: string };
    return data.status === "cancelled" ? "cancelled" : data.status === "already_processed" ? "already_processed" : "error";
  } catch {
    return "error";
  }
}

/** Edit / cancel the pending invoice (cancels it server-side with its private token). */
export function useDraftActions() {
  const { t } = useI18n();
  const { settings } = useCatalog();
  const [busy, setBusy] = useState<"edit" | "cancel" | null>(null);
  const [notice, setNotice] = useState<DraftNotice | null>(null);

  const fill = (s: string, code: string) => s.replace("{code}", `#${code}`);
  const processed = (d: PendingDraft): DraftNotice => ({
    kind: "processed",
    code: d.order_code,
    text: fill(t.cart.alreadyProcessed, d.order_code),
    chatUrl: `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(d.order_code)}`,
  });
  const failed = (d: PendingDraft): DraftNotice => ({ kind: "error", code: d.order_code, text: t.cart.actionFailed });

  const edit = async () => {
    const d = useDraft.getState().draft;
    if (!d || busy) return;
    setBusy("edit");
    setNotice(null);
    const r = await cancelOnServer(d);
    setBusy(null);
    if (r === "already_processed") {
      useDraft.getState().clearDraft();
      return setNotice(processed(d));
    }
    if (r === "error") return setNotice(failed(d));
    // Restore the draft's items (keeping anything added since) and the delivery details.
    const ids = new Set(d.items.map((l) => l.variantId));
    const cart = useCart.getState();
    cart.replaceAll([...d.items, ...cart.lines.filter((l) => !ids.has(l.variantId))]);
    const draft = useDraft.getState();
    draft.setForm(d.customer);
    draft.setReplaces(r === "cancelled" ? d.order_code : null);
    draft.clearDraft();
    useUi.getState().openCart();
  };

  const cancel = async () => {
    const d = useDraft.getState().draft;
    if (!d || busy || !window.confirm(fill(t.cart.cancelConfirm, d.order_code))) return;
    setBusy("cancel");
    setNotice(null);
    const r = await cancelOnServer(d);
    setBusy(null);
    if (r === "error") return setNotice(failed(d));
    useDraft.getState().clearDraft();
    setNotice(r === "already_processed" ? processed(d) : { kind: "cancelled", code: d.order_code, text: fill(t.cart.cancelledNotice, d.order_code) });
  };

  return { busy, notice, clearNotice: () => setNotice(null), edit, cancel };
}
