import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * POST /api/orders/cancel
 * Body: { order_code, customer_token }. The token was returned only to the customer who created the order.
 * Response: { status: "cancelled" } | { status: "already_processed", current_status } | { error }.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE = /^AMR-\d{1,12}$/i;

// Best-effort per-instance throttle (10 attempts / minute / IP).
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 10;
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (throttled(ip)) return fail("rate_limited", 429);

  let body: { order_code?: unknown; customer_token?: unknown };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return fail("order_not_found", 404);
  }
  const code = typeof body.order_code === "string" ? body.order_code.trim() : "";
  const token = typeof body.customer_token === "string" ? body.customer_token.trim() : "";
  if (!CODE.test(code) || !UUID.test(token)) return fail("order_not_found", 404);

  const { data, error } = await createPublicClient().rpc("cancel_pending_order", { p_order_code: code, p_customer_token: token });
  if (error) {
    if (error.message === "order_not_found") return fail("order_not_found", 404);
    console.error("cancel_pending_order failed", error);
    return fail("server_error", 500);
  }
  const result = data as { status: "cancelled" | "already_processed"; current_status?: string };
  return NextResponse.json(result.status === "cancelled" ? { status: "cancelled" } : result);
}
