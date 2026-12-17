"use client";

import { usePathname } from "next/navigation";
import { Loader2, MessageSquareText, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { resolveCart } from "@/lib/catalog/cart";
import { useCart } from "@/stores/cart";
import { isActiveDraft, useDraft } from "@/stores/draft";
import { useMounted, useUi } from "@/stores/ui";
import { useDraftActions } from "./useDraftActions";

/** Compact reminder of an unsent (< 24h) invoice, so shoppers returning from WhatsApp never lose it. */
export function DraftBar() {
  const { t } = useI18n();
  const { getProduct, settings } = useCatalog();
  const mounted = useMounted();
  const pathname = usePathname();
  const draft = useDraft((s) => s.draft);
  const hidden = useDraft((s) => s.hidden);
  const hide = useDraft((s) => s.hide);
  const cartOpen = useUi((s) => s.cartOpen);
  const lines = useCart((s) => s.lines);
  const { busy, notice, clearNotice, edit } = useDraftActions();

  if (!mounted || cartOpen || pathname.startsWith("/admin")) return null;
  const active = isActiveDraft(draft) && !hidden;
  if (!active && !notice) return null;

  // Sit above the mobile bag pill / product add-to-bag bar.
  const onProduct = pathname.startsWith("/products/");
  const bagShown = !onProduct && resolveCart(lines, getProduct, settings).count > 0;
  const offset = onProduct ? "bottom-[5.75rem] md:bottom-4" : bagShown ? "bottom-[5.25rem] lg:bottom-4" : "bottom-4";
  const btn = "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors";

  return (
    <div className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-3 ${offset}`}>
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-xl flex-wrap items-center gap-x-2 gap-y-1.5 rounded-3xl border border-gold/50 bg-surface/95 p-2 ps-4 shadow-soft backdrop-blur-md"
      >
        {notice ? (
          <>
            <p className="min-w-0 flex-1 py-1 text-xs leading-5 text-ink">{notice.text}</p>
            {notice.chatUrl && (
              <a href={notice.chatUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-gold text-ink hover:opacity-90`}>
                <MessageSquareText className="size-4" aria-hidden />
                {t.cart.messageStore}
              </a>
            )}
            <button type="button" onClick={clearNotice} aria-label={t.common.close} className={`${btn} text-ink-soft hover:text-primary`}>
              <X className="size-4" aria-hidden />
            </button>
          </>
        ) : (
          draft && (
            <>
              <p className="min-w-0 basis-full py-1 text-xs font-semibold text-ink sm:basis-auto sm:flex-1">
                {t.cart.draftBar.replace("{code}", "")}
                <span className="font-bold text-primary" dir="ltr">
                  #{draft.order_code}
                </span>
              </p>
              <div className="flex flex-1 items-center justify-end gap-1 sm:flex-none">
                <a href={draft.whatsapp_url} target="_blank" rel="noopener noreferrer" className={`${btn} bg-gold text-ink hover:opacity-90`}>
                  <MessageSquareText className="size-4" aria-hidden />
                  {t.cart.draftSend}
                </a>
                <button type="button" onClick={edit} disabled={!!busy} className={`${btn} bg-muted text-ink hover:bg-rose disabled:opacity-60`}>
                  {busy === "edit" && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
                  {t.cart.draftEdit}
                </button>
                <button type="button" onClick={hide} className={`${btn} text-ink-soft hover:text-primary`}>
                  {t.cart.draftHide}
                </button>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}
