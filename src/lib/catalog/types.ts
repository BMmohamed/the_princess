// Storefront shapes, mapped from Supabase rows in `server.ts` (bilingual `_ar` / `_en` columns).

export type CategorySlug = string;

export type Category = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  sort_order: number;
  is_active: boolean;
};

/** Color key of the hidden variant that a product without options carries (CLAUDE.md §5). */
export const DEFAULT_COLOR_KEY = "default";
export const ONE_SIZE = "One Size";

export type Variant = {
  id: string;
  product_id: string;
  color_key: string;
  color_ar: string;
  color_en: string;
  color_hex: string;
  size: string;
  /** Ignored unless the product tracks inventory */
  stock_quantity: number | null;
  is_available: boolean;
};

export type ColorOption = {
  key: string;
  color_ar: string;
  color_en: string;
  color_hex: string;
  image: string;
};

export type ProductImage = { url: string; color_key: string | null };

export type Product = {
  id: string;
  slug: string;
  category: CategorySlug;
  name_ar: string;
  name_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  description_ar: string;
  description_en: string;
  material_ar: string;
  material_en: string;
  fit_ar: string;
  fit_en: string;
  care_ar: string;
  care_en: string;
  price: number;
  compare_at_price: number | null;
  badge_ar: string;
  badge_en: string;
  size_label: string;
  is_featured: boolean;
  is_available: boolean;
  track_inventory: boolean;
  sizes: string[];
  /** Real color options (excludes the hidden default color of simple products) */
  colors: ColorOption[];
  variants: Variant[];
  images: ProductImage[];
  image: string;
};

export type SizeGuideColumn = { key: string; label_ar: string; label_en: string };
export type SizeGuideRow = { size: string } & Record<string, string>;
export type SizeGuide = { columns: SizeGuideColumn[]; rows: SizeGuideRow[]; note_ar: string; note_en: string };

export type CurrencyPosition = "before" | "after";

export type StoreSettings = {
  store_name_ar: string;
  store_name_en: string;
  currency_code: string;
  currency_symbol: string;
  currency_position: CurrencyPosition;
  delivery_fee: number;
  free_delivery_enabled: boolean;
  free_delivery_threshold: number;
  promo_text_ar: string;
  promo_text_en: string;
  whatsapp_number: string;
  hero_badge_ar: string;
  hero_badge_en: string;
  hero_title_ar: string;
  hero_title_en: string;
  hero_subtitle_ar: string;
  hero_subtitle_en: string;
  hero_image_url: string;
  size_guide: SizeGuide;
};
