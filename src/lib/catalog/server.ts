import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/server";
import { DEFAULT_COLOR_KEY, type Category, type Product, type SizeGuide, type StoreSettings, type Variant } from "./types";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "One Size"];

export const PRODUCT_SELECT =
  "id, slug, category, name_ar, name_en, subtitle_ar, subtitle_en, description_ar, description_en, material_ar, material_en, fit_ar, fit_en, care_ar, care_en, price, compare_at_price, badge_ar, badge_en, size_label, is_featured, is_available, track_inventory, is_published, sort_order, sizes, product_colors(key, color_ar, color_en, color_hex, sort_order), product_variants(id, product_id, color_key, color_ar, color_en, color_hex, size, stock_quantity, is_available), product_images(url, storage_path, color_key, sort_order)";

export const SETTINGS_SELECT =
  "store_name_ar, store_name_en, currency_code, currency_symbol, currency_position, delivery_fee, free_delivery_enabled, free_delivery_threshold, promo_text_ar, promo_text_en, whatsapp_number, hero_badge_ar, hero_badge_en, hero_title_ar, hero_title_en, hero_subtitle_ar, hero_subtitle_en, hero_image_url, size_guide";

type ColorRow = { key: string; color_ar: string; color_en: string; color_hex: string; sort_order: number };
type ImageRow = { url: string; storage_path: string | null; color_key: string | null; sort_order: number };
export type ProductRow = Omit<Product, "colors" | "variants" | "image" | "images" | "price" | "compare_at_price"> & {
  price: number | string;
  compare_at_price: number | string | null;
  is_published: boolean;
  sort_order: number;
  product_colors: ColorRow[];
  product_variants: Variant[];
  product_images: ImageRow[];
};

export type Catalog = { products: Product[]; categories: Category[]; settings: StoreSettings };

const sizeIndex = (s: string) => {
  const i = SIZE_ORDER.indexOf(s);
  return i === -1 ? 50 : i;
};

export function toProduct(row: ProductRow): Product {
  const images = [...row.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => ({ url: i.url, color_key: i.color_key }));
  const first = images[0]?.url ?? "/images/gift-box.webp";
  const colors = [...row.product_colors]
    .filter((c) => c.key !== DEFAULT_COLOR_KEY)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((c) => ({
      key: c.key,
      color_ar: c.color_ar,
      color_en: c.color_en,
      color_hex: c.color_hex,
      image: images.find((i) => i.color_key === c.key)?.url ?? first,
    }));
  const { product_colors, product_variants, product_images, ...rest } = row;
  void product_colors;
  void product_images;
  return {
    ...rest,
    price: Number(row.price),
    compare_at_price: row.compare_at_price == null ? null : Number(row.compare_at_price),
    sizes: [...row.sizes].sort((a, b) => sizeIndex(a) - sizeIndex(b)),
    colors,
    variants: product_variants.map((v) => ({ ...v })),
    images,
    image: first,
  };
}

export function toSettings(s: Record<string, unknown>): StoreSettings {
  const guide = (s.size_guide ?? {}) as Partial<SizeGuide>;
  return {
    ...(s as unknown as StoreSettings),
    currency_position: s.currency_position === "before" ? "before" : "after",
    delivery_fee: Number(s.delivery_fee),
    free_delivery_threshold: Number(s.free_delivery_threshold),
    size_guide: {
      columns: guide.columns ?? [],
      rows: guide.rows ?? [],
      note_ar: guide.note_ar ?? "",
      note_en: guide.note_en ?? "",
    },
  };
}

/** Published catalog (in active categories), active categories and public settings, once per request. */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const supabase = createPublicClient();
  const [productsRes, categoriesRes, settingsRes] = await Promise.all([
    supabase.from("products").select(PRODUCT_SELECT).eq("is_published", true).order("sort_order").order("created_at"),
    supabase.from("categories").select("id, slug, name_ar, name_en, sort_order, is_active").eq("is_active", true).order("sort_order"),
    supabase.from("store_settings").select(SETTINGS_SELECT).eq("id", 1).single(),
  ]);

  if (productsRes.error) throw new Error(`Catalog query failed: ${productsRes.error.message}`);
  if (categoriesRes.error) throw new Error(`Categories query failed: ${categoriesRes.error.message}`);
  if (settingsRes.error) throw new Error(`Settings query failed: ${settingsRes.error.message}`);

  const categories = categoriesRes.data as Category[];
  const active = new Set(categories.map((c) => c.slug));
  const products = (productsRes.data as unknown as ProductRow[])
    .filter((p) => active.has(p.category))
    .map(toProduct)
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured));

  return { products, categories, settings: toSettings(settingsRes.data) };
});
