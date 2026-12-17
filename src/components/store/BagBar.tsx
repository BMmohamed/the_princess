"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { resolveCart } from "@/lib/catalog/cart";
import { useCart } from "@/stores/cart";
import { useMounted, useUi } from "@/stores/ui";

/** Floating bag pill (mobile & tablet), as in design-refs. */
export function BagBar() {
  const { t } = useI18n();
  const { getProduct, settings, price } = useCatalog();
  const mounted = useMounted();
  const lines = useCart((s) => s.lines);
  const openCart = useUi((s) => s.openCart);
  const pathname = usePathname();
  // product pages have their own sticky add-to-bag bar
  if (!mounted || pathname.startsWith("/products/")) return null;
  const { count, subtotal } = resolveCart(lines, getProduct, settings);
  if (count === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
      <button
        type="button"
        onClick={openCart}
        className="pointer-events-auto flex min-h-14 w-full max-w-md items-center gap-3 rounded-full border border-white/10 bg-primary px-3 text-white shadow-[0_12px_30px_-10px_rgb(77_25_50/0.6)] transition-colors hover:bg-primary-hover"
      >
        <span className="grid size-9 place-items-center rounded-full bg-gold text-sm font-bold text-ink">{count}</span>
        <ShoppingBag className="size-5" strokeWidth={1.8} />
        <span className="font-bold">{t.cart.title}</span>
        <span className="ms-auto pe-2 font-bold">{price(subtotal)}</span>
      </button>
    </div>
  );
}
