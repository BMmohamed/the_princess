import { NextResponse, type NextRequest } from "next/server";
import { createPublicClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";

/**
 * POST /api/orders
 * Body: { items: [{ product_id, variant_id, quantity }], customer: { name, phone, address, note? }, locale?, replaces_order_code? }
 * Anything else in the body (prices, totals, fees…) is ignored. Prices, delivery and the
 * sequential invoice code are produced by the database function `create_order`.
 * Response: { order_code, customer_token, whatsapp_url } or { error: <code> }.
 * `replaces_order_code` (an edited order) must name a cancelled invoice; the official message then says so.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KNOWN = new Set([
  "invalid_items",
  "invalid_variant",
  "invalid_quantity",
  "invalid_name",
  "invalid_phone",
  "invalid_address",
  "invalid_note",
  "unavailable",
  "store_not_configured",
  "invalid_replaces",
]);

// Best-effort per-instance throttle (5 orders / minute / IP).
const hits = new Map<string, number[]>();
function throttled(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (throttled(ip)) return fail("rate_limited", 429);

  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return fail("invalid_items", 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_items");
  }
  const b = (body ?? {}) as { items?: unknown; customer?: Record<string, unknown>; locale?: unknown; replaces_order_code?: unknown };

  if (!Array.isArray(b.items) || b.items.length === 0 || b.items.length > 30) return fail("invalid_items");
  const items = [];
  for (const raw of b.items as Record<string, unknown>[]) {
    const product_id = raw?.product_id;
    const variant_id = raw?.variant_id;
    const quantity = raw?.quantity;
    if (typeof product_id !== "string" || !UUID.test(product_id)) return fail("invalid_variant");
    if (typeof variant_id !== "string" || !UUID.test(variant_id)) return fail("invalid_variant");
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 99) return fail("invalid_quantity");
    items.push({ product_id, variant_id, quantity });
  }

  const c = b.customer ?? {};
  const customer = {
    name: str(c.name, 100),
    phone: str(c.phone, 30),
    address: str(c.address, 400),
    note: str(c.note, 500),
  };

  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(b.locale) ? b.locale : isLocale(cookieLocale) ? cookieLocale : "ar";

  let replaces: string | null = null;
  if (b.replaces_order_code != null && b.replaces_order_code !== "") {
    if (typeof b.replaces_order_code !== "string" || !/^AMR-\d{1,12}$/i.test(b.replaces_order_code.trim())) return fail("invalid_replaces");
    replaces = b.replaces_order_code.trim().toUpperCase();
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("create_order", {
    p_items: items,
    p_customer: customer,
    p_locale: locale,
    p_replaces_order_code: replaces,
  });

  if (error) {
    const code = KNOWN.has(error.message) ? error.message : null;
    if (!code) {
      console.error("create_order failed", error);
      return fail("server_error", 500);
    }
    return fail(code, code === "unavailable" ? 409 : code === "store_not_configured" ? 503 : 400);
  }

  const result = data as { order_code: string; customer_token: string; whatsapp_number: string; message: string };
  if (!result.whatsapp_number) return fail("store_not_configured", 503);

  return NextResponse.json({
    order_code: result.order_code,
    customer_token: result.customer_token,
    whatsapp_url: `https://wa.me/${result.whatsapp_number}?text=${encodeURIComponent(result.message)}`,
  });
}
