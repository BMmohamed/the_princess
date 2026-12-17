import { createClient } from "@/lib/supabase/server";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import type { Category } from "@/lib/catalog";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase.from("categories").select("id, slug, name_ar, name_en, sort_order, is_active").order("sort_order"),
    supabase.from("products").select("category"),
  ]);
  const counts: Record<string, number> = {};
  for (const p of prods ?? []) counts[p.category] = (counts[p.category] ?? 0) + 1;
  return <CategoriesManager categories={(cats ?? []) as Category[]} counts={counts} />;
}
