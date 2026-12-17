"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { isProductPurchasable, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { useFavorites } from "@/stores/favorites";
import { useMounted, useUi } from "@/stores/ui";
import { Sheet } from "@/components/ui/Sheet";

export function FavoritesDrawer() {
  const { t, locale } = useI18n();
  const { getProduct, price } = useCatalog();
  const mounted = useMounted();
  const open = useUi((s) => s.favoritesOpen);
  const { close, openQuickAdd } = useUi();
  const ids = useFavorites((s) => s.ids);
  const remove = useFavorites((s) => s.remove);
  const items = (mounted ? ids : []).map((id) => getProduct(id)).filter((p): p is Product => !!p);

  return (
    <Sheet
      open={open}
      onClose={() => close("favoritesOpen")}
      title={t.favorites.title}
      icon={<Heart className="size-6 text-primary" strokeWidth={1.8} />}
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-rose text-primary">
            <Heart className="size-7" strokeWidth={1.6} />
          </span>
          <p className="mt-4 text-ink-soft">{t.favorites.empty}</p>
        </div>
      ) : (
        <ul className="space-y-3 p-4">
          {items.map((p) => {
            const name = localized(p, "name", locale);
            const ok = isProductPurchasable(p);
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-3">
                <Link href={`/products/${p.slug}`} onClick={() => close("favoritesOpen")} className="shrink-0">
                  <Image src={p.image} alt={name} width={120} height={160} className="aspect-[3/4] w-[4.5rem] rounded-2xl object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/products/${p.slug}`} onClick={() => close("favoritesOpen")} className="block truncate font-bold text-ink">
                    {name}
                  </Link>
                  <p className="mt-1 text-sm font-bold text-primary">{price(p.price)}</p>
                  {!ok && <p className="mt-0.5 text-xs text-ink-soft">{t.product.outOfStock}</p>}
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={!ok}
                    onClick={() => openQuickAdd(p.slug)}
                    aria-label={`${t.favorites.add}: ${name}`}
                    className="grid size-10 place-items-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
                  >
                    <Plus className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    aria-label={`${t.common.remove}: ${name}`}
                    className="grid size-10 place-items-center rounded-full bg-muted text-ink-soft transition-colors hover:bg-rose hover:text-primary"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
