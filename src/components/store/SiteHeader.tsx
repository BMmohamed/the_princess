"use client";

import Link from "next/link";
import { Heart, Search, ShoppingBag } from "lucide-react";
import { AlAmiraLogo } from "@/components/brand/AlAmiraLogo";
import { LocaleToggle } from "@/components/brand/LocaleToggle";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useFavorites } from "@/stores/favorites";
import { useCart } from "@/stores/cart";
import { useMounted, useUi } from "@/stores/ui";
import { useSearch } from "@/stores/search";

export function SiteHeader({ showSearch = true }: { showSearch?: boolean }) {
  const { t } = useI18n();
  const mounted = useMounted();
  const favCount = useFavorites((s) => s.ids.length);
  const cartCount = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const { openFavorites, openCart } = useUi();
  const { query, setQuery } = useSearch();

  const search = (
    <label className="flex h-12 w-full items-center gap-2.5 rounded-full border border-border bg-muted/70 px-4 text-ink-soft transition-colors focus-within:border-gold focus-within:bg-surface">
      <Search className="size-[18px] shrink-0" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.common.search}
        aria-label={t.common.search}
        className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
      />
    </label>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="container-page flex h-[68px] items-center justify-between gap-4 md:h-20">
        <Link href="/" aria-label={t.brand.name} className="shrink-0">
          <AlAmiraLogo size={42} />
        </Link>

        {showSearch && <div className="hidden max-w-md flex-1 md:block">{search}</div>}

        <div className="flex items-center gap-2">
          <LocaleToggle />
          <button
            type="button"
            onClick={openFavorites}
            aria-label={t.common.favorites}
            className="relative grid size-11 place-items-center rounded-full border border-border bg-surface text-primary transition-colors hover:bg-rose"
          >
            <Heart className="size-5" strokeWidth={1.8} />
            {mounted && favCount > 0 && (
              <span className="absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-white">
                {favCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={openCart}
            aria-label={t.common.bag}
            className="relative hidden size-11 place-items-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover md:grid"
          >
            <ShoppingBag className="size-5" strokeWidth={1.8} />
            {mounted && cartCount > 0 && (
              <span className="absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-ink">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
      {showSearch && <div className="container-page pb-3 md:hidden">{search}</div>}
    </header>
  );
}
