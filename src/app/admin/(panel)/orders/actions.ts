"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const STATUSES = new Set(["confirmed", "shipped", "completed", "cancelled"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type StatusResult = { ok: true } | { ok: false; error: string; detail?: string };

/** Runs the atomic database transition (stock deduction on confirm, restock on cancel). The function checks is_admin(). */
export async function setOrderStatus(orderId: string, status: string): Promise<StatusResult> {
  if (!UUID.test(orderId) || !STATUSES.has(status)) return { ok: false, error: "invalid_transition" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_order_status", { p_order_id: orderId, p_status: status });
  if (error) {
    const known = ["invalid_transition", "insufficient_stock", "forbidden", "order_not_found"];
    return { ok: false, error: known.includes(error.message) ? error.message : "unknown", detail: error.details ?? undefined };
  }
  revalidatePath("/admin/orders");
  return { ok: true };
}
