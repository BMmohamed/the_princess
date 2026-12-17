"use client";

import { Check } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { findVariant, isOneSize, isVariantPurchasable, type Product } from "@/lib/catalog";
import { useUi } from "@/stores/ui";

type Props = {
  product: Product;
  color: string | null;
  size: string | null;
  onColor: (key: string) => void;
  onSize: (size: string) => void;
};

/** Color + size selection. Both are required before adding (never a default/random variant). */
export function VariantPicker({ product, color, size, onColor, onSize }: Props) {
  const { t, locale } = useI18n();
  const openSizeGuide = useUi((s) => s.openSizeGuide);
  const selectedColor = product.colors.find((c) => c.key === color);
  const oneSize = isOneSize(product);

  const colorHasStock = (key: string) =>
    product.sizes.some((s) => {
      const v = findVariant(product, key, s);
      return v && isVariantPurchasable(product, v);
    });
  const sizeAvailable = (s: string) => {
    if (color) {
      const v = findVariant(product, color, s);
      return !!v && isVariantPurchasable(product, v);
    }
    return product.variants.some((v) => v.size === s && isVariantPurchasable(product, v));
  };

  const chosenVariant = color && size ? findVariant(product, color, size) : undefined;
  const low =
    chosenVariant && product.track_inventory && (chosenVariant.stock_quantity ?? 0) > 0 && (chosenVariant.stock_quantity ?? 0) <= 3
      ? chosenVariant.stock_quantity
      : null;

  return (
    <div className="divide-y divide-border">
      {product.colors.length > 0 && (
      <div className="pb-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-bold text-ink">{t.product.color}</span>
          <span className="text-sm text-ink-soft">{selectedColor ? localized(selectedColor, "color", locale) : t.product.chooseColor}</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {product.colors.map((c) => {
            const active = c.key === color;
            const ok = colorHasStock(c.key);
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => onColor(c.key)}
                aria-pressed={active}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors ${
                  active ? "border-primary bg-rose text-primary ring-1 ring-primary" : "border-border bg-muted/60 text-ink hover:border-primary/40"
                } ${ok ? "" : "opacity-50"}`}
              >
                <span className="size-4 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c.color_hex }} />
                {localized(c, "color", locale)}
              </button>
            );
          })}
        </div>
      </div>
      )}

      <div className={product.colors.length > 0 ? "pt-5" : ""}>
        <div className="mb-3 flex items-center justify-between">
          <span className="font-bold text-ink">{t.product.size}</span>
          {!oneSize && (
            <button type="button" onClick={() => openSizeGuide(product.sizes, onSize)} className="text-sm text-ink-soft underline-offset-4 hover:text-primary hover:underline">
              {t.product.sizeGuide}
            </button>
          )}
        </div>
        <div className={`grid gap-2.5 ${oneSize ? "grid-cols-1" : product.sizes.length >= 5 ? "grid-cols-5" : "grid-cols-4"}`}>
          {product.sizes.map((s) => {
            const active = s === size;
            const ok = sizeAvailable(s);
            return (
              <button
                key={s}
                type="button"
                disabled={!ok}
                onClick={() => onSize(s)}
                aria-pressed={active}
                className={`inline-flex min-h-12 items-center justify-center gap-1 rounded-full border text-sm font-bold transition-colors ${
                  active
                    ? "border-primary bg-primary text-white shadow-soft"
                    : ok
                      ? "border-border bg-muted/60 text-ink hover:border-primary/40"
                      : "cursor-not-allowed border-border bg-muted/40 text-ink-soft/50 line-through"
                }`}
              >
                {active && <Check className="size-3.5" />}
                {oneSize ? t.product.oneSize : s}
              </button>
            );
          })}
        </div>
        {low && <p className="mt-3 text-sm font-semibold text-primary">{t.product.lowStock.replace("{n}", String(low))}</p>}
      </div>
    </div>
  );
}
