"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type CatResult = { ok: true } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type CatInput = { id?: string | null; slug: string; name_ar: string; name_en: string; is_active: boolean };

function clean(c: CatInput) {
  const row = { slug: c.slug.trim().toLowerCase(), name_ar: c.name_ar.trim(), name_en: c.name_en.trim(), is_active: !!c.is_active };
  if (!SLUG.test(row.slug) || !row.name_ar || row.name_ar.length > 60 || row.name_en.length > 60) return null;
  return row;
}

const fail = (code?: string): CatResult => ({ ok: false, error: code === "23505" ? "slug_taken" : code === "23503" ? "in_use" : "unknown" });

/** Slug changes cascade to products (FK on update cascade). */
export async function saveCategory(input: CatInput): Promise<CatResult> {
  const row = clean(input);
  if (!row) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  if (input.id) {
    if (!UUID.test(input.id)) return { ok: false, error: "invalid" };
    const { error, count } = await supabase.from("categories").update(row, { count: "exact" }).eq("id", input.id);
    if (error || count === 0) return fail(error?.code);
  } else {
    const { data: last } = await supabase.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1);
    const { error } = await supabase.from("categories").insert({ ...row, sort_order: (last?.[0]?.sort_order ?? 0) + 1 });
    if (error) return fail(error.code);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function reorderCategories(ids: string[]): Promise<CatResult> {
  if (!ids.every((id) => UUID.test(id))) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase.from("categories").update({ sort_order: i + 1 }).eq("id", id);
    if (error) return fail(error.code);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Blocked while products are linked (also enforced by the FK: on delete restrict). */
export async function deleteCategory(id: string): Promise<CatResult> {
  if (!UUID.test(id)) return { ok: false, error: "invalid" };
  const supabase = await createClient();
  const { data: cat } = await supabase.from("categories").select("slug").eq("id", id).single();
  if (!cat) return { ok: false, error: "unknown" };
  const { count } = await supabase.from("products").select("id", { count: "exact", head: true }).eq("category", cat.slug);
  if ((count ?? 0) > 0) return { ok: false, error: "in_use" };
  const { error, count: deleted } = await supabase.from("categories").delete({ count: "exact" }).eq("id", id);
  if (error || deleted === 0) return fail(error?.code);
  revalidatePath("/", "layout");
  return { ok: true };
}
