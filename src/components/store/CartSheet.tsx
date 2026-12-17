"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, Loader2, MessageSquareText, ShoppingBag, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { isOneSize } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { resolveCart } from "@/lib/catalog/cart";
import { useCart } from "@/stores/cart";
import { useMounted, useUi } from "@/stores/ui";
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
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<{ code: string; url: string } | null>(null);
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
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { order_code?: string; whatsapp_url?: string; error?: string };
      if (!res.ok || !data.order_code || !data.whatsapp_url) {
        tab?.close();
        const code = (data.error ?? "server_error") as keyof typeof t.cart.errors;
        setMessage(t.cart.errors[code] ?? t.cart.errors.server_error);
        if (code === "unavailable" || code === "invalid_variant") router.refresh();
        return;
      }
      setPlaced({ code: data.order_code, url: data.whatsapp_url });
      clear();
      setForm({ name: "", phone: "", address: "", note: "" });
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
    setPlaced(null);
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
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-rose text-primary">
            <CheckCircle2 className="size-8" strokeWidth={1.6} />
          </span>
          <h3 className="mt-4 font-display text-2xl font-bold text-ink">{t.cart.placedTitle}</h3>
          <p className="mt-2 text-sm text-ink-soft">{t.cart.placedText}</p>
          <p className="mt-5 rounded-2xl border border-dashed border-gold bg-gold-soft/30 px-6 py-3">
            <span className="block text-xs text-ink-soft">{t.cart.invoiceCode}</span>
            <span className="text-2xl font-bold tracking-wider text-primary" dir="ltr">{placed.code}</span>
          </p>
          <a
            href={placed.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-gold font-bold text-ink transition-opacity hover:opacity-90"
          >
            <MessageSquareText className="size-5" />
            {t.cart.openWhatsapp}
          </a>
          <button type="button" onClick={closeCart} className="mt-3 min-h-11 text-sm font-semibold text-ink-soft hover:text-primary">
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
