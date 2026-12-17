"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { badgeText, isOnSale, isOneSize, isProductPurchasable, sizeRange, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { useFavorites } from "@/stores/favorites";
import { useMounted, useUi } from "@/stores/ui";

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { t, locale } = useI18n();
  const { price } = useCatalog();
  const mounted = useMounted();
  const isFav = useFavorites((s) => s.ids.includes(product.id));
  const toggleFav = useFavorites((s) => s.toggle);
  const openQuickAdd = useUi((s) => s.openQuickAdd);
  const name = localized(product, "name", locale);
  const available = isProductPurchasable(product);
  const fav = mounted && isFav;

  const badge = badgeText(product, locale) || (isOnSale(product) ? t.product.badgeSale : "");
  const oneSize = isOneSize(product) && !product.size_label;
  const corner = oneSize ? badge || t.product.oneSize : sizeRange(product);

  return (
    <article className="group">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-muted">
        <Link href={`/products/${product.slug}`} aria-label={name} className="block">
          <Image
            src={product.image}
            alt={name}
            width={560}
            height={750}
            priority={priority}
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
            className={`aspect-[3/4] h-auto w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] ${available ? "" : "opacity-60 grayscale-[35%]"}`}
          />
        </Link>

        <span className="absolute start-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm">
          <bdi dir={oneSize ? undefined : "ltr"}>{corner}</bdi>
        </span>

        {badge && !oneSize && (
          <span className="absolute start-3 top-11 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">{badge}</span>
        )}

        <button
          type="button"
          onClick={() => toggleFav(product.id)}
          aria-label={fav ? t.common.removeFromFavorites : t.common.addToFavorites}
          aria-pressed={fav}
          className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-surface/90 text-primary shadow-sm transition-colors hover:bg-rose"
        >
          <Heart className={`size-4 ${fav ? "fill-primary" : ""}`} strokeWidth={1.9} />
        </button>

        {available ? (
          <button
            type="button"
            onClick={() => openQuickAdd(product.slug)}
            aria-label={`${t.common.quickAdd}: ${name}`}
            className="absolute bottom-3 end-3 grid size-11 place-items-center rounded-full bg-surface text-ink shadow-soft transition-colors hover:bg-primary hover:text-white"
          >
            <Plus className="size-5" />
          </button>
        ) : (
          <span className="absolute inset-x-3 bottom-3 rounded-full bg-ink/80 py-2 text-center text-xs font-bold text-white">
            {t.product.outOfStock}
          </span>
        )}
      </div>

      <Link href={`/products/${product.slug}`} className="mt-3 block px-1">
        <h3 className="truncate text-[15px] font-bold text-ink">{name}</h3>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[15px] font-bold text-primary">{price(product.price)}</span>
          {product.compare_at_price && (
            <span className="text-xs text-ink-soft line-through">{price(product.compare_at_price)}</span>
          )}
          <span className="ms-auto flex -space-x-1 rtl:space-x-reverse">
            {product.colors.slice(0, 4).map((c) => (
              <span
                key={c.key}
                title={localized(c, "color", locale)}
                className="size-3.5 rounded-full border border-surface ring-1 ring-border"
                style={{ backgroundColor: c.color_hex }}
              />
            ))}
          </span>
        </div>
      </Link>
    </article>
  );
}
