"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeftRight, ArrowRight, Heart, ShoppingBag, Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { badgeText, findVariant, initialColor, isOnSale, isOneSize, isProductPurchasable, isVariantPurchasable, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { useCart } from "@/stores/cart";
import { useFavorites } from "@/stores/favorites";
import { useMounted, useUi } from "@/stores/ui";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { SiteHeader } from "./SiteHeader";
import { VariantPicker } from "./VariantPicker";

export function ProductView({ product }: { product: Product }) {
  const { t, locale } = useI18n();
  const { price } = useCatalog();
  const mounted = useMounted();
  const add = useCart((s) => s.add);
  const openCart = useUi((s) => s.openCart);
  const isFav = useFavorites((s) => s.ids.includes(product.id));
  const toggleFav = useFavorites((s) => s.toggle);
  const fav = mounted && isFav;

  const [color, setColor] = useState<string | null>(initialColor(product));
  const [size, setSize] = useState<string | null>(isOneSize(product) ? product.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const gallery = useMemo(
    () => {
      const list = product.images.map((i) => ({ src: i.url, key: i.color_key }));
      return list.length ? list : [{ src: product.image, key: null as string | null }];
    },
    [product],
  );

  const name = localized(product, "name", locale);
  const variant = color && size ? findVariant(product, color, size) : undefined;
  const ok = !!variant && isVariantPurchasable(product, variant);
  const available = isProductPurchasable(product);

  const onColor = (key: string) => {
    setColor(key);
    const idx = gallery.findIndex((g) => g.key === key);
    if (idx >= 0) setActive(idx);
    if (size && !isOneSize(product)) {
      const v = findVariant(product, key, size);
      if (!v || !isVariantPurchasable(product, v)) setSize(null);
    }
  };

  const onAdd = () => {
    if (!variant || !ok) return;
    add(product.id, variant.id, qty);
    openCart();
  };

  const addLabel = !available
    ? t.product.unavailable
    : ok
      ? `${t.product.addToBag} · ${price(product.price * qty)}`
      : !color && !size
        ? t.product.chooseBoth
        : !color
          ? t.product.chooseColor
          : t.product.chooseSize;

  const addButton = (
    <button
      type="button"
      onClick={onAdd}
      disabled={!ok}
      className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-[15px] font-bold text-white shadow-soft transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-primary/45 disabled:shadow-none"
    >
      <ShoppingBag className="size-5" strokeWidth={1.8} />
      {addLabel}
    </button>
  );

  return (
    <>
      {/* Mobile top bar (design-refs) */}
      <div className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md md:hidden">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/" aria-label={t.common.back} className="grid size-11 place-items-center rounded-full bg-muted text-ink">
            <ArrowRight className="size-5 ltr:-scale-x-100" />
          </Link>
          <span className="font-display text-2xl font-bold text-ink">{t.brand.name}</span>
          <button
            type="button"
            onClick={() => toggleFav(product.id)}
            aria-label={fav ? t.common.removeFromFavorites : t.common.addToFavorites}
            aria-pressed={fav}
            className="grid size-11 place-items-center rounded-full bg-muted text-primary"
          >
            <Heart className={`size-5 ${fav ? "fill-primary" : ""}`} strokeWidth={1.9} />
          </button>
        </div>
      </div>
      <div className="hidden md:block">
        <SiteHeader showSearch={false} />
      </div>

      <main className="container-page pb-32 pt-5 md:pb-12 md:pt-10">
        <div className="md:grid md:grid-cols-2 md:gap-10 lg:gap-16">
          {/* Gallery */}
          <div className="md:sticky md:top-28 md:self-start">
            <div className="relative overflow-hidden rounded-4xl border border-border bg-muted">
              <Image
                key={gallery[active].src}
                src={gallery[active].src}
                alt={name}
                width={560}
                height={750}
                priority
                sizes="(min-width: 768px) 45vw, 100vw"
                className={`aspect-[3/4] h-auto w-full object-cover ${available ? "" : "grayscale-[30%]"}`}
              />
              {(badgeText(product, locale) || isOnSale(product)) && (
                <span className="absolute end-4 top-4 rounded-full bg-surface/95 px-4 py-1.5 text-sm font-bold text-primary shadow-sm">
                  {badgeText(product, locale) || t.product.badgeSale}
                </span>
              )}
              <button
                type="button"
                onClick={() => toggleFav(product.id)}
                aria-label={fav ? t.common.removeFromFavorites : t.common.addToFavorites}
                className="absolute start-4 top-4 hidden size-11 place-items-center rounded-full bg-surface/95 text-primary shadow-sm md:grid"
              >
                <Heart className={`size-5 ${fav ? "fill-primary" : ""}`} strokeWidth={1.9} />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2.5 sm:gap-3">
              {gallery.map((g, i) => (
                <button
                  key={g.src}
                  type="button"
                  onClick={() => {
                    setActive(i);
                    if (g.key) onColor(g.key);
                  }}
                  className={`overflow-hidden rounded-3xl border-2 transition-colors ${i === active ? "border-primary" : "border-transparent hover:border-border"}`}
                >
                  <Image src={g.src} alt="" width={200} height={200} className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="mt-7 md:mt-0">
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-display text-[2rem] font-bold leading-tight text-ink lg:text-[2.6rem]">{name}</h1>
              <span
                className={`mt-2 shrink-0 rounded-full px-4 py-1.5 text-sm font-bold ${available ? "bg-gold-soft/60 text-ink" : "bg-muted text-ink-soft"}`}
              >
                {available ? t.product.inStock : t.product.outOfStock}
              </span>
            </div>
            <p className="mt-1.5 text-ink-soft">{localized(product, "subtitle", locale)}</p>
            <p className="mt-4 flex items-baseline gap-3">
              <span className="text-[2rem] font-bold text-primary">{price(product.price)}</span>
              {product.compare_at_price && (
                <span className="text-lg text-ink-soft line-through">{price(product.compare_at_price)}</span>
              )}
            </p>

            <div className="mt-6 rounded-4xl border border-border bg-surface p-5 sm:p-6">
              <VariantPicker product={product} color={color} size={size} onColor={onColor} onSize={setSize} />
            </div>

            <div className="mt-5 hidden items-center gap-3 md:flex">
              <QtyStepper value={qty} onChange={setQty} />
              {addButton}
            </div>

            <div className="mt-5 rounded-4xl border border-border bg-surface p-5 sm:p-6">
              <h2 className="font-display text-2xl font-bold text-ink">{t.product.details}</h2>
              <p className="mt-3 leading-7 text-ink-soft">{localized(product, "description", locale)}</p>
              <dl className="mt-5 space-y-3 border-t border-border pt-5 text-[15px]">
                {(
                  [
                    [t.product.material, localized(product, "material", locale)],
                    [t.product.fit, localized(product, "fit", locale)],
                    [t.product.care, localized(product, "care", locale)],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-ink-soft">{k}</dt>
                    <dd className="text-end font-bold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { icon: Truck, label: t.product.fastDelivery },
                { icon: ArrowLeftRight, label: t.product.freeExchange },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex min-h-16 items-center gap-3 rounded-3xl border border-border bg-surface px-4 py-3">
                  <Icon className="size-6 shrink-0 text-primary" strokeWidth={1.8} />
                  <span className="text-sm font-bold text-ink">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Mobile sticky add bar (design-refs) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md md:hidden">
        <div className="container-page flex items-center gap-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {addButton}
          <QtyStepper value={qty} onChange={setQty} />
        </div>
      </div>
    </>
  );
}
