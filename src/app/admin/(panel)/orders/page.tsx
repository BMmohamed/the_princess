import { createClient } from "@/lib/supabase/server";
import { OrdersView, type AdminOrder } from "@/components/admin/OrdersView";

const STATUSES = ["pending", "confirmed", "shipped", "completed", "cancelled"] as const;

type Search = Promise<{ q?: string; status?: string; id?: string }>;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Search }) {
  const { q = "", status = "", id = "" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("orders")
    .select("id, order_code, status, customer_name, customer_phone, total, currency_code, currency_symbol, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const term = q.trim();
  if (term) {
    const code = term.toUpperCase().replace(/\s+/g, "");
    if (/^(AMR-?)?\d+$/.test(code)) {
      const num = code.replace(/\D/g, "");
      const digits = term.replace(/[^0-9]/g, "");
      query = query.or(`order_code.eq.AMR-${num},customer_phone.ilike.%${digits}%`);
    } else {
      const digits = term.replace(/[^0-9]/g, "");
      if (!digits) query = query.eq("id", "00000000-0000-0000-0000-000000000000");
      else query = query.ilike("customer_phone", `%${digits}%`);
    }
  }
  if ((STATUSES as readonly string[]).includes(status)) query = query.eq("status", status);

  const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [{ data: list }, { count: staleCount }] = await Promise.all([
    query,
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending").lt("created_at", staleBefore),
  ]);
  const orders = list ?? [];

  const selectedId = id || (term && orders.length === 1 ? orders[0].id : "");
  let selected: AdminOrder | null = null;
  if (selectedId) {
    const { data } = await supabase
      .from("orders")
      .select(
        "id, order_code, status, customer_name, customer_phone, customer_address, customer_note, locale, currency_code, currency_symbol, subtotal, delivery_fee, total, whatsapp_message, inventory_deducted, replaces_order_code, created_at, order_items(id, name_ar, name_en, color_ar, color_en, size, unit_price, quantity, line_total), order_status_events(id, from_status, to_status, reason, created_at)",
      )
      .eq("id", selectedId)
      .maybeSingle();
    selected = (data as unknown as AdminOrder) ?? null;
  }

  return <OrdersView orders={orders} selected={selected} q={q} status={status} staleCount={staleCount ?? 0} />;
}
