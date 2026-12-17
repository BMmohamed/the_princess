"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, Loader2, MessageSquareText, PencilLine, ShoppingBag, Truck, XCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { isOneSize } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { resolveCart } from "@/lib/catalog/cart";
import { useCart } from "@/stores/cart";
import { useMounted, useUi } from "@/stores/ui";
import { EMPTY_FORM, isActiveDraft, useDraft } from "@/stores/draft";
import { useDraftActions } from "./useDraftActions";
import { Sheet } from "@/components/ui/Sheet";
import { QtyStepper } from "@/components/ui/QtyStepper";

const field =
  "w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/70 focus:border-gold";

export function CartSheet() {
  const { t, locale } = useI18n();
  const { getProduct, settings, price } = useCatalog();
  const mounted = useMounted();
  const open = useUi((s) => s.cartOpen);
  const close = useUi((s) => s.close);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const cart = resolveCart(mounted ? lines : [], getProduct, settings);
  const form = useDraft((s) => s.form);
  const setForm = useDraft((s) => s.setForm);
  const replaces = useDraft((s) => s.replaces);
  const draft = useDraft((s) => s.draft);
  const placedOpen = useDraft((s) => s.placedOpen);
  const placed = mounted && placedOpen && isActiveDraft(draft) ? draft : null;
  const actions = useDraftActions();
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const clear = useCart((s) => s.clear);
  const router = useRouter();

  const remaining = settings.free_delivery_threshold - cart.subtotal;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setMessage(t.cart.required);
      return;
    }
    setMessage(null);
    setSubmitting(true);
    // Opened during the click so popup blockers allow it; pointed at WhatsApp once the server answers.
    const tab = window.open("", "_blank");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // IDs, quantities and customer info only. The server looks up prices and totals.
        body: JSON.stringify({
          items: cart.lines.map((l) => ({ product_id: l.productId, variant_id: l.variantId, quantity: l.quantity })),
          customer: form,
          locale,
          ...(replaces ? { replaces_order_code: replaces } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        order_code?: string;
        customer_token?: string;
        whatsapp_url?: string;
        error?: string;
      };
      if (!res.ok || !data.order_code || !data.whatsapp_url || !data.customer_token) {
        tab?.close();
        const code = (data.error ?? "server_error") as keyof typeof t.cart.errors;
        setMessage(t.cart.errors[code] ?? t.cart.errors.server_error);
        if (code === "unavailable" || code === "invalid_variant") router.refresh();
        if (code === "invalid_replaces") useDraft.getState().setReplaces(null);
        return;
      }
      const d = useDraft.getState();
      d.setDraft({
        order_code: data.order_code,
        customer_token: data.customer_token,
        whatsapp_url: data.whatsapp_url,
        items: cart.lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
        customer: form,
        total: cart.total,
        created_at: Date.now(),
      });
      d.setReplaces(null);
      d.setForm(EMPTY_FORM);
      d.setPlacedOpen(true);
      actions.clearNotice();
      clear();
      if (tab) tab.location.href = data.whatsapp_url;
      router.refresh();
    } catch {
      tab?.close();
      setMessage(t.cart.errors.server_error);
    } finally {
      setSubmitting(false);
    }
  };

  const closeCart = () => {
    close("cartOpen");
    useDraft.getState().setPlacedOpen(false);
    actions.clearNotice();
    setMessage(null);
  };

  const footer =
    cart.count > 0 ? (
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-ink-soft">
            <span>{t.cart.subtotal}</span>
            <span className="font-semibold text-ink">{price(cart.subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-soft">
            <span>{t.cart.delivery}</span>
            <span className="font-semibold text-ink">{cart.delivery === 0 ? t.cart.free : price(cart.delivery)}</span>
          </div>
        </div>
        <div className="flex items-end justify-between border-t border-border pt-3">
          <span className="text-ink-soft">{t.cart.total}</span>
          <span className="text-2xl font-bold text-ink">{price(cart.total)}</span>
        </div>
        {message && (
          <p className="flex items-start gap-2 rounded-2xl bg-rose px-3 py-2.5 text-xs leading-5 text-primary">
            <Info className="mt-0.5 size-4 shrink-0" />
            {message}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-gold font-bold text-ink transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="size-5 animate-spin" /> : <MessageSquareText className="size-5" />}
          {submitting ? t.cart.submitting : t.cart.checkout}
        </button>
        <p className="text-center text-[11px] text-ink-soft">{t.cart.estimateNote}</p>
      </form>
    ) : undefined;

  return (
    <Sheet
      open={open}
      onClose={closeCart}
      title={t.cart.title}
      icon={<ShoppingBag className="size-6 text-primary" strokeWidth={1.8} />}
      footer={footer}
    >
      {placed ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-rose text-primary">
            <CheckCircle2 className="size-8" strokeWidth={1.6} />
          </span>
          <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-ink">
            {t.cart.placedTitle.split("{code}")[0]}
            <span dir="ltr" className="text-primary">#{placed.order_code}</span>
            {t.cart.placedTitle.split("{code}")[1]}
          </h3>
          <p className="mt-2 text-sm leading-6 text-ink-soft">{t.cart.placedText}</p>
          <p className="mt-5 rounded-2xl border border-dashed border-gold bg-gold-soft/30 px-6 py-3">
            <span className="block text-xs text-ink-soft">{t.cart.invoiceCode}</span>
            <span className="text-2xl font-bold tracking-wider text-primary" dir="ltr">{placed.order_code}</span>
          </p>
          <a
            href={placed.whatsapp_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-gold font-bold text-ink transition-opacity hover:opacity-90"
          >
            <MessageSquareText className="size-5" />
            {t.cart.openWhatsapp}
          </a>
          <div className="mt-3 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={actions.edit}
              disabled={!!actions.busy}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-surface text-sm font-bold text-ink transition-colors hover:border-primary/40 disabled:opacity-60"
            >
              {actions.busy === "edit" ? <Loader2 className="size-4 animate-spin" /> : <PencilLine className="size-4" />}
              {t.cart.editOrder}
            </button>
            <button
              type="button"
              onClick={actions.cancel}
              disabled={!!actions.busy}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-surface text-sm font-bold text-ink-soft transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
            >
              {actions.busy === "cancel" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
              {t.cart.cancelOrder}
            </button>
          </div>
          {actions.notice && <NoticeBox notice={actions.notice} label={t.cart.messageStore} />}
          <button type="button" onClick={closeCart} className="mt-3 min-h-11 text-sm font-semibold text-ink-soft hover:text-primary">
            {t.cart.continueShopping}
          </button>
        </div>
      ) : actions.notice && cart.count === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <NoticeBox notice={actions.notice} label={t.cart.messageStore} />
          <button
            type="button"
            onClick={closeCart}
            className="mt-5 min-h-11 rounded-full bg-primary px-6 text-sm font-bold text-white hover:bg-primary-hover"
          >
            {t.cart.continueShopping}
          </button>
        </div>
      ) : cart.count === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-rose text-primary">
            <ShoppingBag className="size-7" strokeWidth={1.6} />
          </span>
          <p className="mt-4 text-ink-soft">{t.cart.empty}</p>
          <button
            type="button"
            onClick={closeCart}
            className="mt-5 min-h-11 rounded-full bg-primary px-6 text-sm font-bold text-white hover:bg-primary-hover"
          >
            {t.cart.emptyCta}
          </button>
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {settings.free_delivery_enabled && (
            <div className="flex items-center gap-2.5 rounded-2xl bg-muted px-4 py-3 text-xs font-semibold text-ink">
              <Truck className="size-4 shrink-0 text-primary" />
              {cart.freeDelivery
                ? t.cart.freeDeliveryUnlocked
                : t.cart.freeDeliveryHint.replace("{amount}", price(remaining))}
            </div>
          )}

          {cart.lines.map((l) => {
            const color = l.product.colors.find((c) => c.key === l.variant.color_key);
            return (
              <div key={l.variantId} className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-3">
                <Image
                  src={color?.image ?? l.product.image}
                  alt=""
                  width={120}
                  height={160}
                  className="aspect-[3/4] w-[4.5rem] shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink">{localized(l.product, "name", locale)}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {color && localized(color, "color", locale)}
                    {" · "}
                    {isOneSize(l.product) ? t.product.oneSize : `${t.cart.sizeShort} ${l.variant.size}`}
                  </p>
                  <p className="mt-1 text-sm font-bold text-primary">{price(l.lineTotal)}</p>
                </div>
                <QtyStepper size="sm" allowZero value={l.quantity} onChange={(n) => setQuantity(l.variantId, n)} />
              </div>
            );
          })}

          {replaces && (
            <p className="flex items-start gap-2 rounded-2xl border border-gold/50 bg-gold-soft/30 px-3 py-2.5 text-xs leading-5 text-ink">
              <PencilLine className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {t.cart.editingNotice.split("{code}")[0]}
                <span dir="ltr" className="font-bold">#{replaces}</span>
                {t.cart.editingNotice.split("{code}")[1]}
              </span>
            </p>
          )}

          <fieldset className="space-y-2.5 pt-3">
            <legend className="mb-2.5 text-sm font-bold text-ink">{t.cart.customer}</legend>
            <input className={field} placeholder={t.cart.name} aria-label={t.cart.name} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={field} placeholder={t.cart.phone} aria-label={t.cart.phone} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <textarea className={`${field} min-h-20 resize-none`} placeholder={t.cart.addressPlaceholder} aria-label={t.cart.address} autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <input className={field} placeholder={t.cart.notePlaceholder} aria-label={t.cart.note} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </fieldset>
        </div>
      )}
    </Sheet>
  );
}

function NoticeBox({ notice, label }: { notice: { kind: string; text: string; chatUrl?: string }; label: string }) {
  return (
    <div role="status" className="mt-4 w-full rounded-2xl bg-rose px-4 py-3 text-start text-sm leading-6 text-primary">
      <p className="flex items-start gap-2">
        <Info className="mt-1 size-4 shrink-0" />
        {notice.text}
      </p>
      {notice.chatUrl && (
        <a
          href={notice.chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-gold text-sm font-bold text-ink hover:opacity-90"
        >
          <MessageSquareText className="size-4" />
          {label}
        </a>
      )}
    </div>
  );
}
