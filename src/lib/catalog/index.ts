import type { Locale } from "@/lib/i18n/config";
import { ONE_SIZE, type Product, type SizeGuideRow, type StoreSettings, type Variant } from "./types";

export * from "./types";

/** Hybrid inventory rule (see CLAUDE.md §5). */
export function isVariantPurchasable(product: Product, v: Variant): boolean {
  if (!product.is_available || !v.is_available) return false;
  if (product.track_inventory) return (v.stock_quantity ?? 0) > 0;
  return true;
}

export function findVariant(product: Product, colorKey: string, size: string): Variant | undefined {
  return product.variants.find((v) => v.color_key === colorKey && v.size === size);
}

export function isProductPurchasable(product: Product): boolean {
  return product.is_available && product.variants.some((v) => isVariantPurchasable(product, v));
}

export function isOneSize(product: Product): boolean {
  return product.sizes.length === 1 && product.sizes[0] === ONE_SIZE;
}

/** e.g. "S-XL" */
export function sizeRange(product: Product): string {
  if (product.size_label) return product.size_label;
  const s = product.sizes;
  if (s.length === 0) return "";
  if (s.length === 1) return s[0];
  return `${s[0]}-${s[s.length - 1]}`;
}

export function formatPrice(
  amount: number,
  _locale: Locale,
  s: Pick<StoreSettings, "currency_symbol"> & Partial<Pick<StoreSettings, "currency_position">>,
): string {
  const n = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(amount);
  return s.currency_position === "before" ? `${s.currency_symbol}${n}` : `${n} ${s.currency_symbol}`;
}

/** Product has no color/size options (one hidden default variant). */
export function isSimple(product: Product): boolean {
  return product.colors.length === 0;
}

/** Initial color selection: preset when there is nothing to choose. */
export function initialColor(product: Product): string | null {
  if (product.colors.length === 0) return product.variants[0]?.color_key ?? null;
  return product.colors.length === 1 ? product.colors[0].key : null;
}

export function badgeText(product: Product, locale: Locale): string {
  return (locale === "en" ? product.badge_en || product.badge_ar : product.badge_ar || product.badge_en).trim();
}

export function isOnSale(product: Product): boolean {
  return product.compare_at_price != null && product.compare_at_price > product.price;
}


/** Picks the smallest size whose upper bounds fit every given measurement. */
export function recommendSize(rows: SizeGuideRow[], m: { bust?: number; waist?: number; hip?: number }): string | null {
  const has = [m.bust, m.waist, m.hip].some((x) => x && x > 0);
  if (!has) return null;
  const upper = (r: string | undefined) => {
    const parts = String(r ?? "").split(/[–-]/).map((x) => Number(x.trim()));
    return parts[parts.length - 1] || Infinity;
  };
  for (const row of rows) {
    if ((!m.bust || m.bust <= upper(row.bust)) && (!m.waist || m.waist <= upper(row.waist)) && (!m.hip || m.hip <= upper(row.hip))) {
      return row.size;
    }
  }
  return rows.length ? `${rows[rows.length - 1].size}+` : null;
}
