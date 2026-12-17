"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { findVariant, initialColor, isOneSize, isVariantPurchasable, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { useCart } from "@/stores/cart";
import { useUi } from "@/stores/ui";
import { Sheet } from "@/components/ui/Sheet";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { VariantPicker } from "./VariantPicker";

export function QuickAddModal() {
  const slug = useUi((s) => s.quickAddSlug);
  const close = useUi((s) => s.close);
  const { getProduct } = useCatalog();
  const product = slug ? getProduct(slug) : undefined;
  return (
    <Sheet open={!!product} onClose={() => close("quickAdd")} variant="modal" title={<QuickTitle />}>
      {/* key resets the selection for each product */}
      {product && <QuickAddBody key={product.id} product={product} />}
    </Sheet>
  );
}

function QuickTitle() {
  const { t } = useI18n();
  return <span>{t.common.quickAdd}</span>;
}

function QuickAddBody({ product }: { product: Product }) {
  const { t, locale } = useI18n();
  const { price } = useCatalog();
  const add = useCart((s) => s.add);
  const { openCart } = useUi();
  const [color, setColor] = useState<string | null>(initialColor(product));
  const [size, setSize] = useState<string | null>(isOneSize(product) ? product.sizes[0] : null);
  const [qty, setQty] = useState(1);

  const variant = color && size ? findVariant(product, color, size) : undefined;
  const ok = !!variant && isVariantPurchasable(product, variant);
  const image = product.colors.find((c) => c.key === color)?.image ?? product.image;
  const name = localized(product, "name", locale);

  const onColor = (key: string) => {
    setColor(key);
    if (size) {
      const v = findVariant(product, key, size);
      if (!v || !isVariantPurchasable(product, v)) setSize(isOneSize(product) ? size : null);
    }
  };

  return (
    <div className="p-5">
      <div className="flex gap-4">
        <Image src={image} alt={name} width={160} height={213} className="aspect-[3/4] w-28 shrink-0 rounded-2xl border border-border object-cover sm:w-32" />
        <div className="min-w-0 pt-1">
          <h3 className="text-lg font-bold text-ink">{name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{localized(product, "subtitle", locale)}</p>
          <p className="mt-3 text-xl font-bold text-primary">
            {price(product.price)}
            {product.compare_at_price && (
              <span className="ms-2 text-sm font-normal text-ink-soft line-through">{price(product.compare_at_price)}</span>
            )}
          </p>
          <Link href={`/products/${product.slug}`} className="mt-2 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
            {t.product.viewDetails}
          </Link>
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-border p-4">
        <VariantPicker product={product} color={color} size={size} onColor={onColor} onSize={setSize} />
      </div>

      <div className="mt-5 flex items-center gap-3">
        <QtyStepper value={qty} onChange={setQty} />
        <button
          type="button"
          disabled={!ok}
          onClick={() => {
            if (!variant) return;
            add(product.id, variant.id, qty);
            openCart();
          }}
          className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 text-[15px] font-bold text-white shadow-soft transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-primary/40 disabled:shadow-none"
        >
          <ShoppingBag className="size-5" strokeWidth={1.8} />
          {ok
            ? `${t.product.addToBag} · ${price(product.price * qty)}`
            : !color && !size
              ? t.product.chooseBoth
              : !color
                ? t.product.chooseColor
                : t.product.chooseSize}
        </button>
      </div>
    </div>
  );
}
