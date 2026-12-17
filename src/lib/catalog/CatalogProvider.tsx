"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatPrice, type Category, type Product, type StoreSettings } from "./index";

type CatalogContextValue = {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  /** Category name for the active locale */
  categoryName: (slug: string) => string;
  /** Looks up by id or slug. */
  getProduct: (idOrSlug: string) => Product | undefined;
  /** Formats an amount in the store currency for the active locale. */
  price: (amount: number) => string;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({
  products,
  categories,
  settings,
  children,
}: {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  children: React.ReactNode;
}) {
  const { locale } = useI18n();
  const index = useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) {
      m.set(p.id, p);
      m.set(p.slug, p);
    }
    return m;
  }, [products]);

  const getProduct = useCallback((key: string) => index.get(key), [index]);
  const price = useCallback((amount: number) => formatPrice(amount, locale, settings), [locale, settings]);

  const categoryName = useCallback(
    (slug: string) => {
      const c = categories.find((x) => x.slug === slug);
      if (!c) return slug;
      return (locale === "en" ? c.name_en || c.name_ar : c.name_ar || c.name_en) || slug;
    },
    [categories, locale],
  );

  const value = useMemo(
    () => ({ products, categories, settings, categoryName, getProduct, price }),
    [products, categories, settings, categoryName, getProduct, price],
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return ctx;
}
