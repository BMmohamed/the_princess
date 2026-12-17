"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import { DEFAULT_COLOR_KEY, ONE_SIZE, type Category } from "@/lib/catalog";
import type { ProductRow } from "@/lib/catalog/server";
import { deleteProduct, saveProduct } from "@/app/admin/(panel)/products/actions";
import { ImageUploader, type UploadedImage } from "./ImageUploader";
import { BiField, Card, inputClass, Notice, PrimaryButton, TextInput, Toggle } from "./ui";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", ONE_SIZE];

type VariantDraft = {
  uid: string;
  id: string | null;
  key: string | null;
  color_ar: string;
  color_en: string;
  color_hex: string;
  size: string;
  stock: string;
  is_available: boolean;
};

const BI = ["name", "subtitle", "description", "badge", "material", "fit", "care"] as const;
type Bi = (typeof BI)[number];

type Draft = {
  slug: string;
  category: string;
  price: string;
  compare_at_price: string;
  size_label: string;
  is_featured: boolean;
  sort_order: string;
  is_published: boolean;
  is_available: boolean;
  track_inventory: boolean;
  simple_stock: string;
  simple_available: boolean;
  variants: VariantDraft[];
  images: UploadedImage[];
} & Record<`${Bi}_${"ar" | "en"}`, string>;

let uidSeq = 0;
const uid = () => `v${++uidSeq}`;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

function hashKey(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `c${h.toString(36)}`;
}

/** One stable color_key per distinct Arabic color name; keeps existing keys so image links survive edits. */
function colorKeys(variants: VariantDraft[]) {
  const map = new Map<string, string>();
  const used = new Set<string>();
  for (const v of variants) {
    const name = v.color_ar.trim();
    if (!name || map.has(name) || !v.key || v.key === DEFAULT_COLOR_KEY) continue;
    map.set(name, v.key);
    used.add(v.key);
  }
  for (const v of variants) {
    const name = v.color_ar.trim();
    if (!name || map.has(name)) continue;
    let key = slugify(v.color_en) || hashKey(name);
    while (used.has(key)) key = `${key}-2`;
    map.set(name, key);
    used.add(key);
  }
  return map;
}

function fromRow(row?: ProductRow): Draft {
  const all = row?.product_variants ?? [];
  const simple = !row || all.every((v) => v.color_key === DEFAULT_COLOR_KEY);
  const def = all.find((v) => v.color_key === DEFAULT_COLOR_KEY);
  const colorOrder = new Map((row?.product_colors ?? []).map((c) => [c.key, c.sort_order]));
  const variants = simple
    ? []
    : [...all]
        .sort(
          (a, b) =>
            (colorOrder.get(a.color_key) ?? 0) - (colorOrder.get(b.color_key) ?? 0) ||
            SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size),
        )
        .map((v) => ({
          uid: uid(),
          id: v.id,
          key: v.color_key,
          color_ar: v.color_ar,
          color_en: v.color_en,
          color_hex: v.color_hex,
          size: v.size,
          stock: v.stock_quantity == null ? "" : String(v.stock_quantity),
          is_available: v.is_available,
        }));
  const bi = Object.fromEntries(
    BI.flatMap((f) => [
      [`${f}_ar`, (row?.[`${f}_ar` as keyof ProductRow] as string) ?? ""],
      [`${f}_en`, (row?.[`${f}_en` as keyof ProductRow] as string) ?? ""],
    ]),
  ) as Record<`${Bi}_${"ar" | "en"}`, string>;
  return {
    ...bi,
    slug: row?.slug ?? "",
    category: row?.category ?? "",
    price: row ? String(Number(row.price)) : "",
    compare_at_price: row?.compare_at_price != null ? String(Number(row.compare_at_price)) : "",
    size_label: row?.size_label ?? "",
    is_featured: row?.is_featured ?? false,
    sort_order: String(row?.sort_order ?? 0),
    is_published: row?.is_published ?? true,
    is_available: row?.is_available ?? true,
    track_inventory: row?.track_inventory ?? false,
    simple_stock: def?.stock_quantity == null ? "" : String(def.stock_quantity),
    simple_available: def?.is_available ?? true,
    variants,
    images: [...(row?.product_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => ({ url: i.url, storage_path: i.storage_path, color_key: i.color_key })),
  };
}

export function ProductForm({ categories, initial }: { categories: Category[]; initial?: ProductRow }) {
  const { t, locale } = useI18n();
  const tp = t.admin.products;
  const tf = tp.fields;
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => fromRow(initial));
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const [quick, setQuick] = useState({ color_ar: "", color_en: "", color_hex: "#c8a062", sizes: "S, M, L, XL" });

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setSaved(false);
    setD((x) => ({ ...x, [k]: v }));
  };
  const setVariant = (i: number, patch: Partial<VariantDraft>) =>
    set(
      "variants",
      d.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)),
    );

  const keys = useMemo(() => colorKeys(d.variants), [d.variants]);
  const colorOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const v of d.variants) {
      const k = keys.get(v.color_ar.trim());
      if (k && !seen.has(k)) seen.set(k, (locale === "en" ? v.color_en || v.color_ar : v.color_ar) || k);
    }
    return [...seen].map(([key, label]) => ({ key, label }));
  }, [d.variants, keys, locale]);

  const autoLabel = useMemo(() => {
    const sizes = [...new Set(d.variants.map((v) => v.size.trim()).filter(Boolean))].sort(
      (a, b) => (SIZE_ORDER.indexOf(a) + 1 || 50) - (SIZE_ORDER.indexOf(b) + 1 || 50),
    );
    if (sizes.length === 0) return ONE_SIZE;
    return sizes.length === 1 ? sizes[0] : `${sizes[0]}-${sizes[sizes.length - 1]}`;
  }, [d.variants]);

  const addQuick = () => {
    if (!quick.color_ar.trim()) return;
    const sizes = quick.sizes
      .split(/[,،\s]+/)
      .map((s) => s.trim().toUpperCase().replace("ONE SIZE", ONE_SIZE))
      .filter(Boolean);
    const rows = (sizes.length ? sizes : [ONE_SIZE]).map((size) => ({
      uid: uid(),
      id: null,
      key: null,
      color_ar: quick.color_ar.trim(),
      color_en: quick.color_en.trim(),
      color_hex: quick.color_hex,
      size,
      stock: "",
      is_available: true,
    }));
    set("variants", [...d.variants, ...rows]);
    setQuick((q) => ({ ...q, color_ar: "", color_en: "" }));
  };

  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!d.category) return setError(tp.errors.invalid_category);
    const payload = {
      id: initial?.id ?? null,
      ...Object.fromEntries(BI.flatMap((f) => [[`${f}_ar`, d[`${f}_ar`].trim()], [`${f}_en`, d[`${f}_en`].trim()]])),
      slug: d.slug.trim(),
      category: d.category,
      price: num(d.price),
      compare_at_price: num(d.compare_at_price),
      size_label: d.size_label.trim(),
      is_featured: d.is_featured,
      sort_order: Math.trunc(Number(d.sort_order) || 0),
      is_published: d.is_published,
      is_available: d.is_available,
      track_inventory: d.track_inventory,
      simple_stock: num(d.simple_stock),
      simple_available: d.simple_available,
      variants: d.variants.map((v) => ({
        id: v.id,
        color_key: keys.get(v.color_ar.trim()) ?? "",
        color_ar: v.color_ar.trim(),
        color_en: v.color_en.trim(),
        color_hex: v.color_hex,
        size: v.size.trim(),
        stock_quantity: num(v.stock),
        is_available: v.is_available,
      })),
      images: d.images.map((i) => ({
        ...i,
        color_key: i.color_key && colorOptions.some((c) => c.key === i.color_key) ? i.color_key : null,
      })),
    };
    if (payload.price == null || Number.isNaN(payload.price)) return setError(tp.errors.invalid_price);
    startTransition(async () => {
      const res = await saveProduct(payload);
      if (!res.ok) {
        setError(tp.errors[res.error as keyof typeof tp.errors] ?? tp.errors.unknown);
        return;
      }
      setSaved(true);
      if (!initial && res.data) router.replace(`/admin/products/${res.data.id}`);
      else router.refresh();
    });
  };

  const remove = () => {
    if (!initial) return;
    const name = initial.name_ar;
    if (!window.confirm(tp.deleteConfirm.replace("{name}", name))) return;
    startTransition(async () => {
      const res = await deleteProduct(initial.id);
      if (!res.ok) return setError(tp.errors[res.error as keyof typeof tp.errors] ?? tp.errors.unknown);
      router.replace("/admin/products");
      router.refresh();
    });
  };

  const simple = d.variants.length === 0;

  return (
    <main className="container-page py-6 lg:py-8">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link
              href="/admin/products"
              aria-label={t.admin.ui.back}
              className="grid size-11 place-items-center rounded-full border border-border bg-surface text-ink-soft hover:text-primary"
            >
              <ArrowRight className="size-4 ltr:-scale-x-100" />
            </Link>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{initial ? tp.editTitle : tp.newTitle}</h1>
          </div>
          {initial && (
            <Link href={`/products/${initial.slug}`} target="_blank" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t.admin.nav.viewStore}
            </Link>
          )}
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-5">
            <Card title={tp.sections.basics}>
              <div className="space-y-4">
                <BiField
                  label={tf.name}
                  ar={d.name_ar}
                  en={d.name_en}
                  maxLength={120}
                  onChange={(l, v) => {
                    set(`name_${l}`, v);
                    if (l === "en" && !slugTouched) set("slug", slugify(v));
                  }}
                />
                <BiField label={tf.subtitle} ar={d.subtitle_ar} en={d.subtitle_en} maxLength={160} onChange={(l, v) => set(`subtitle_${l}`, v)} />
                <BiField label={tf.description} multiline ar={d.description_ar} en={d.description_en} onChange={(l, v) => set(`description_${l}`, v)} />
                <BiField label={tf.badge} ar={d.badge_ar} en={d.badge_en} maxLength={30} onChange={(l, v) => set(`badge_${l}`, v)} />
              </div>
            </Card>

            <Card title={tp.sections.specs}>
              <div className="space-y-4">
                <BiField label={tf.material} ar={d.material_ar} en={d.material_en} onChange={(l, v) => set(`material_${l}`, v)} />
                <BiField label={tf.fit} ar={d.fit_ar} en={d.fit_en} onChange={(l, v) => set(`fit_${l}`, v)} />
                <BiField label={tf.care} ar={d.care_ar} en={d.care_en} onChange={(l, v) => set(`care_${l}`, v)} />
              </div>
            </Card>

            <Card title={tp.sections.media}>
              <p className="mb-3 text-xs text-ink-soft">{tf.imagesHint}</p>
              <ImageUploader images={d.images} onChange={(v) => set("images", v)} folder="products" colors={colorOptions} />
            </Card>

            <Card title={tp.sections.inventory}>
              <div className="space-y-4">
                <Toggle checked={d.is_available} onChange={(v) => set("is_available", v)} label={tf.isAvailable} hint={tf.isAvailableHint} />
                <Toggle checked={d.track_inventory} onChange={(v) => set("track_inventory", v)} label={tf.trackInventory} hint={tf.trackInventoryHint} />

                <div className="border-t border-border pt-4">
                  <h3 className="font-bold text-ink">{tf.variants}</h3>
                  <p className="mt-1 text-xs leading-5 text-ink-soft">{tf.variantsHint}</p>

                  {simple ? (
                    <div className="mt-3 grid gap-3 rounded-2xl bg-muted/60 p-4 sm:grid-cols-2">
                      <p className="text-sm font-bold text-ink sm:col-span-2">{tf.noVariants}</p>
                      <Toggle checked={d.simple_available} onChange={(v) => set("simple_available", v)} label={tf.variantAvailable} />
                      <TextInput
                        label={tf.simpleStock}
                        type="number"
                        min={0}
                        inputMode="numeric"
                        dir="ltr"
                        disabled={!d.track_inventory}
                        value={d.simple_stock}
                        onChange={(e) => set("simple_stock", e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[40rem] text-sm">
                        <thead className="text-xs text-ink-soft">
                          <tr className="text-start">
                            <th className="pb-2 text-start font-bold">{tf.colorHex}</th>
                            <th className="pb-2 text-start font-bold">{tf.colorAr}</th>
                            <th className="pb-2 text-start font-bold">{tf.colorEn}</th>
                            <th className="pb-2 text-start font-bold">{tf.size}</th>
                            <th className="pb-2 text-start font-bold">{tf.stock}</th>
                            <th className="pb-2 text-start font-bold">{tf.variantAvailable}</th>
                            <th className="pb-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {d.variants.map((v, i) => (
                            <tr key={v.uid}>
                              <td className="py-2 pe-2">
                                <input
                                  type="color"
                                  aria-label={`${tf.colorHex} ${i + 1}`}
                                  value={v.color_hex}
                                  onChange={(e) => setVariant(i, { color_hex: e.target.value })}
                                  className="h-11 w-12 cursor-pointer rounded-xl border border-border bg-surface p-1"
                                />
                              </td>
                              <td className="py-2 pe-2">
                                <input
                                  aria-label={`${tf.colorAr} ${i + 1}`}
                                  dir="rtl"
                                  value={v.color_ar}
                                  onChange={(e) => setVariant(i, { color_ar: e.target.value })}
                                  className={inputClass}
                                />
                              </td>
                              <td className="py-2 pe-2">
                                <input
                                  aria-label={`${tf.colorEn} ${i + 1}`}
                                  dir="ltr"
                                  value={v.color_en}
                                  onChange={(e) => setVariant(i, { color_en: e.target.value })}
                                  className={inputClass}
                                />
                              </td>
                              <td className="py-2 pe-2">
                                <input
                                  aria-label={`${tf.size} ${i + 1}`}
                                  dir="ltr"
                                  list="amira-sizes"
                                  value={v.size}
                                  onChange={(e) => setVariant(i, { size: e.target.value })}
                                  className={`${inputClass} w-28`}
                                />
                              </td>
                              <td className="py-2 pe-2">
                                <input
                                  aria-label={`${tf.stock} ${i + 1}`}
                                  type="number"
                                  min={0}
                                  inputMode="numeric"
                                  dir="ltr"
                                  disabled={!d.track_inventory}
                                  value={v.stock}
                                  onChange={(e) => setVariant(i, { stock: e.target.value })}
                                  className={`${inputClass} w-20`}
                                />
                              </td>
                              <td className="py-2 pe-2">
                                <Toggle compact checked={v.is_available} onChange={(x) => setVariant(i, { is_available: x })} label={`${tf.variantAvailable} ${i + 1}`} />
                              </td>
                              <td className="py-2">
                                <button
                                  type="button"
                                  aria-label={`${t.admin.ui.remove} ${i + 1}`}
                                  onClick={() => set("variants", d.variants.filter((_, k) => k !== i))}
                                  className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-rose hover:text-primary"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <datalist id="amira-sizes">
                        {SIZE_ORDER.map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    </div>
                  )}

                  <div className="mt-4 rounded-2xl border border-dashed border-border p-4">
                    <p className="mb-3 text-sm font-bold text-ink">{tf.quickAdd}</p>
                    <div className="grid gap-2 sm:grid-cols-[auto_1fr_1fr_1fr_auto] sm:items-end">
                      <input
                        type="color"
                        aria-label={tf.colorHex}
                        value={quick.color_hex}
                        onChange={(e) => setQuick({ ...quick, color_hex: e.target.value })}
                        className="h-11 w-12 cursor-pointer rounded-xl border border-border bg-surface p-1"
                      />
                      <input
                        aria-label={tf.colorAr}
                        placeholder={tf.colorAr}
                        dir="rtl"
                        value={quick.color_ar}
                        onChange={(e) => setQuick({ ...quick, color_ar: e.target.value })}
                        className={inputClass}
                      />
                      <input
                        aria-label={tf.colorEn}
                        placeholder={tf.colorEn}
                        dir="ltr"
                        value={quick.color_en}
                        onChange={(e) => setQuick({ ...quick, color_en: e.target.value })}
                        className={inputClass}
                      />
                      <input
                        aria-label={tf.sizesCsv}
                        placeholder={tf.sizesCsv}
                        dir="ltr"
                        value={quick.sizes}
                        onChange={(e) => setQuick({ ...quick, sizes: e.target.value })}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={addQuick}
                        disabled={!quick.color_ar.trim()}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-sm font-bold text-white disabled:opacity-40"
                      >
                        <Plus className="size-4" />
                        {t.admin.ui.add}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        set("variants", [
                          ...d.variants,
                          { uid: uid(), id: null, key: null, color_ar: "", color_en: "", color_hex: "#cccccc", size: "", stock: "", is_available: true },
                        ])
                      }
                      className="mt-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      + {tf.addVariant}
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card title={tp.sections.pricing}>
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-ink-soft">{tf.category}</span>
                  <select value={d.category} onChange={(e) => set("category", e.target.value)} className={inputClass} required>
                    <option value="" disabled>
                      —
                    </option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {localized(c, "name", locale)}
                      </option>
                    ))}
                  </select>
                </label>
                <TextInput label={tf.price} type="number" min={0} step="0.01" inputMode="decimal" dir="ltr" required value={d.price} onChange={(e) => set("price", e.target.value)} />
                <TextInput
                  label={tf.compareAt}
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  dir="ltr"
                  value={d.compare_at_price}
                  onChange={(e) => set("compare_at_price", e.target.value)}
                />
                <TextInput
                  label={tf.sizeLabel}
                  hint={tf.sizeLabelHint.replace("{auto}", autoLabel)}
                  dir="ltr"
                  maxLength={20}
                  placeholder={autoLabel}
                  value={d.size_label}
                  onChange={(e) => set("size_label", e.target.value)}
                />
              </div>
            </Card>

            <Card title={tp.sections.visibility}>
              <div className="space-y-4">
                <Toggle checked={d.is_published} onChange={(v) => set("is_published", v)} label={tf.published} />
                <Toggle checked={d.is_featured} onChange={(v) => set("is_featured", v)} label={tf.featured} />
                <TextInput label={tf.sortOrder} type="number" dir="ltr" value={d.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
                <TextInput
                  label={tf.slug}
                  hint={tf.slugHint}
                  dir="ltr"
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  value={d.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", e.target.value.toLowerCase());
                  }}
                />
              </div>
            </Card>

            <div className="sticky bottom-20 space-y-3 rounded-3xl border border-border bg-surface/95 p-4 shadow-soft backdrop-blur lg:bottom-4">
              {error && <Notice>{error}</Notice>}
              {saved && !error && (
                <Notice tone="success">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-4" />
                    {t.admin.ui.saved}
                  </span>
                </Notice>
              )}
              <PrimaryButton type="submit" busy={pending} className="w-full">
                {pending && <Loader2 className="size-4 animate-spin" />}
                {pending ? t.admin.ui.saving : t.admin.ui.save}
              </PrimaryButton>
              {initial && (
                <button
                  type="button"
                  onClick={remove}
                  disabled={pending}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border text-sm font-bold text-ink-soft hover:border-primary hover:text-primary"
                >
                  <Trash2 className="size-4" />
                  {tp.delete}
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </main>
  );
}
