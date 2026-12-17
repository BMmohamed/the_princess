"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { RotateCcw } from "lucide-react";
import { useSearch } from "@/stores/search";
import { ProductCard } from "./ProductCard";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

export function Collection() {
  const { t } = useI18n();
  const { products, categories, categoryName } = useCatalog();
  const [cat, setCat] = useState<string>("all");
  const query = useSearch((s) => s.query.trim().toLowerCase());
  const setQuery = useSearch((s) => s.setQuery);

  const list = useMemo(
    () =>
      products.filter((p) => {
        if (cat !== "all" && p.category !== cat) return false;
        if (!query) return true;
        return [p.name_ar, p.name_en, p.subtitle_ar, p.subtitle_en, categoryName(p.category)]
          .join(" ")
          .toLowerCase()
          .includes(query);
      }),
    [cat, query, products, categoryName],
  );

  const range = useMemo(() => {
    const all = new Set(list.flatMap((p) => p.sizes));
    const s = SIZE_ORDER.filter((x) => all.has(x));
    return s.length ? `${s[0]} - ${s[s.length - 1]}` : "";
  }, [list]);

  const used = new Set(products.map((p) => p.category));
  const chips = ["all", ...categories.filter((c) => used.has(c.slug)).map((c) => c.slug)];

  return (
    <section id="collection" className="scroll-mt-32">
      <div className="flex flex-wrap gap-2.5" role="tablist">
        {chips.map((c) => {
          const active = c === cat;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCat(c)}
              className={`min-h-11 rounded-full border px-6 text-sm font-bold transition-colors ${
                active ? "border-primary bg-primary text-white shadow-soft" : "border-border bg-surface text-ink hover:border-primary/40"
              }`}
            >
              {c === "all" ? t.categories.all : categoryName(c)}
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex items-end justify-between gap-4">
        <h2 className="font-display text-[1.75rem] font-bold text-ink sm:text-3xl">{t.home.newArrivals}</h2>
        {range && (
          <span className="pb-1 text-sm text-ink-soft">
            {t.home.sizesLabel} <span dir="ltr">{range}</span>
          </span>
        )}
      </div>

      {list.length ? (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="mt-10 flex flex-col items-center gap-5 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
          <p className="text-ink-soft">{t.home.noResults}</p>
          {(cat !== "all" || query) && (
            <button
              type="button"
              onClick={() => {
                setCat("all");
                setQuery("");
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RotateCcw className="size-4" aria-hidden />
              {t.home.resetFilters}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
