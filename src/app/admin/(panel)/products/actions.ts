"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET } from "@/lib/supabase/storage-bucket";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KNOWN = ["invalid_slug", "slug_taken", "invalid_name", "invalid_price", "invalid_variant", "duplicate_variant", "invalid_payload", "forbidden"];

function refreshStore() {
  revalidatePath("/", "layout");
}

function mapError(error: { message: string; code?: string }) {
  if (KNOWN.includes(error.message)) return error.message;
  if (error.code === "23503") return "invalid_category";
  if (error.code === "23505") return "duplicate_variant";
  return "unknown";
}

export async function setProductAvailable(id: string, value: boolean): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "invalid_payload" };
  const supabase = await createClient();
  const { error, count } = await supabase.from("products").update({ is_available: value }, { count: "exact" }).eq("id", id);
  if (error || count === 0) return { ok: false, error: error ? mapError(error) : "forbidden" };
  refreshStore();
  return { ok: true };
}

export async function saveProduct(payload: Record<string, unknown>): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_save_product", { p: payload });
  if (error) return { ok: false, error: mapError(error) };
  const res = data as { id: string; removed_paths: string[] };
  if (res.removed_paths?.length) await supabase.storage.from(IMAGE_BUCKET).remove(res.removed_paths);
  refreshStore();
  return { ok: true, data: { id: res.id } };
}

/** Hard delete: colors, variants and images cascade; order_items keep their snapshot (product_id → null). */
export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: "invalid_payload" };
  const supabase = await createClient();
  const { data: imgs } = await supabase.from("product_images").select("storage_path").eq("product_id", id);
  const { error, count } = await supabase.from("products").delete({ count: "exact" }).eq("id", id);
  if (error || count === 0) return { ok: false, error: error ? mapError(error) : "forbidden" };
  const paths = (imgs ?? []).map((i) => i.storage_path).filter((p): p is string => !!p);
  if (paths.length) await supabase.storage.from(IMAGE_BUCKET).remove(paths);
  refreshStore();
  return { ok: true };
}
