import "server-only";
import { createClient } from "@/lib/supabase/server";
import { PRODUCT_SELECT, SETTINGS_SELECT, toProduct, toSettings, type ProductRow } from "@/lib/catalog/server";
import type { Category } from "@/lib/catalog";

/** Admin reads go through the signed-in client so unpublished rows are visible (RLS: is_admin()). */
export async function getAdminCatalog() {
  const supabase = await createClient();
  const [p, c, s] = await Promise.all([
    supabase.from("products").select(PRODUCT_SELECT).order("sort_order").order("created_at"),
    supabase.from("categories").select("id, slug, name_ar, name_en, sort_order, is_active").order("sort_order"),
    supabase.from("store_settings").select(SETTINGS_SELECT).eq("id", 1).single(),
  ]);
  const rows = (p.data ?? []) as unknown as ProductRow[];
  return {
    rows,
    products: rows.map(toProduct),
    categories: (c.data ?? []) as Category[],
    settings: s.data ? toSettings(s.data) : null,
  };
}
