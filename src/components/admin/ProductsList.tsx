"use client";

/* eslint-disable @next/next/no-img-element -- admin thumbnails */
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Star } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { isProductPurchasable, type Category, type Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { setProductAvailable } from "@/app/admin/(panel)/products/actions";
import { inputClass, Notice, Toggle } from "./ui";

type Row = Product & { is_published: boolean };

export function ProductsList({ products, categories }: { products: Row[]; categories: Category[] }) {
  const { t, locale } = useI18n();
  const { price } = useCatalog();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();
  const tp = t.admin.products;

  const catName = (slug: string) => {
    const c = categories.find((x) => x.slug === slug);
    return c ? localized(c, "name", locale) : slug;
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter(
      (p) => (!cat || p.category === cat) && (!term || [p.name_ar, p.name_en, p.slug].join(" ").toLowerCase().includes(term)),
    );
  }, [products, q, cat]);

  const toggle = (p: Row, value: boolean) => {
    setError(null);
    setOptimistic((o) => ({ ...o, [p.id]: value }));
    startTransition(async () => {
      const res = await setProductAvailable(p.id, value);
      if (!res.ok) {
        setOptimistic((o) => ({ ...o, [p.id]: !value }));
        setError(tp.errors[res.error as keyof typeof tp.errors] ?? tp.errors.unknown);
      }
      router.refresh();
    });
  };

  return (
    <main className="container-page py-6 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">{tp.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">{tp.count.replace("{n}", String(products.length))}</p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white shadow-soft hover:bg-primary-hover"
        >
          <Plus className="size-4" />
          {tp.new}
        </Link>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{tp.search}</span>
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tp.search} className={`${inputClass} min-h-12 rounded-full ps-11`} />
        </label>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          aria-label={tp.fields.category}
          className={`${inputClass} min-h-12 rounded-full sm:w-56`}
        >
          <option value="">{tp.allCategories}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {localized(c, "name", locale)}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}

      {list.length === 0 ? (
        <p className="mt-6 rounded-3xl border border-border bg-surface p-10 text-center text-sm text-ink-soft">{tp.empty}</p>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((p) => {
            const avail = optimistic[p.id] ?? p.is_available;
            const sellable = avail && isProductPurchasable({ ...p, is_available: avail });
            const stock = p.track_inventory ? p.variants.reduce((s, v) => s + (v.stock_quantity ?? 0), 0) : null;
            const name = localized(p, "name", locale);
            return (
              <li key={p.id} className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-3">
                <Link href={`/admin/products/${p.id}`} className="shrink-0">
                  <img src={p.image} alt="" className="aspect-[3/4] w-16 rounded-2xl object-cover sm:w-20" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-1.5 font-bold text-ink hover:text-primary">
                    {p.is_featured && <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-label={tp.fields.featured} />}
                    <span className="truncate">{name}</span>
                  </Link>
                  <p className="truncate text-xs text-ink-soft" dir={locale === "ar" ? "ltr" : "rtl"}>
                    {locale === "ar" ? p.name_en : p.name_ar}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-primary">{price(p.price)}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-ink-soft">{catName(p.category)}</span>
                    <span className={`rounded-full px-2 py-0.5 font-bold ${sellable ? "bg-rose text-primary" : "bg-ink/80 text-white"}`}>
                      {sellable ? tp.available : tp.outOfStock}
                    </span>
                    {!p.is_published && <span className="rounded-full border border-border px-2 py-0.5 text-ink-soft">{tp.unpublished}</span>}
                    {stock !== null && <span className="text-ink-soft">{tp.stockTotal.replace("{n}", String(stock))}</span>}
                  </div>
                </div>
                <div className="grid min-h-11 place-items-center px-1">
                  <Toggle compact checked={avail} onChange={(v) => toggle(p, v)} label={`${tp.toggleAvailable}: ${name}`} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
