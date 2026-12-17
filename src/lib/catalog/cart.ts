import type { Product, StoreSettings, Variant } from "./index";
import type { CartLine } from "@/stores/cart";

export type ResolvedLine = CartLine & { product: Product; variant: Variant; lineTotal: number };

/** Display-only estimate. The authoritative totals are computed by the server in create_order (CLAUDE.md §6). */
export function resolveCart(lines: CartLine[], getProduct: (id: string) => Product | undefined, settings: StoreSettings) {
  const resolved: ResolvedLine[] = [];
  for (const l of lines) {
    const product = getProduct(l.productId);
    const variant = product?.variants.find((v) => v.id === l.variantId);
    if (product && variant) resolved.push({ ...l, product, variant, lineTotal: product.price * l.quantity });
  }
  const subtotal = resolved.reduce((s, l) => s + l.lineTotal, 0);
  const freeDelivery = settings.free_delivery_enabled && subtotal >= settings.free_delivery_threshold;
  const delivery = resolved.length === 0 || freeDelivery ? 0 : settings.delivery_fee;
  const count = resolved.reduce((s, l) => s + l.quantity, 0);
  return { lines: resolved, subtotal, delivery, total: subtotal + delivery, count, freeDelivery };
}
