"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatPrice, type StoreSettings } from "@/lib/catalog";
import { saveSettings, type SettingsInput } from "@/app/admin/(panel)/settings/actions";
import { ImageUploader } from "./ImageUploader";
import { BiField, Card, inputClass, Notice, PrimaryButton, TextInput, Toggle } from "./ui";

type Initial = StoreSettings & { hero_image_path: string | null };

export function SettingsForm({ initial }: { initial: Initial }) {
  const { t, locale } = useI18n();
  const ts = t.admin.settingsPage;
  const router = useRouter();
  const [d, setD] = useState({
    ...initial,
    delivery_fee: String(initial.delivery_fee),
    free_delivery_threshold: String(initial.free_delivery_threshold),
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => {
    setSaved(false);
    setD((x) => ({ ...x, [k]: v }));
  };
  const guide = d.size_guide;
  const setGuide = (g: typeof guide) => set("size_guide", g);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload: SettingsInput = {
      ...d,
      delivery_fee: Number(d.delivery_fee),
      free_delivery_threshold: Number(d.free_delivery_threshold || 0),
    };
    startTransition(async () => {
      const res = await saveSettings(payload);
      if (!res.ok) return setError(ts.errors[res.error as keyof typeof ts.errors] ?? ts.errors.unknown);
      setSaved(true);
      router.refresh();
    });
  };

  const preview = formatPrice(1450, locale, { currency_symbol: d.currency_symbol || "?", currency_position: d.currency_position });

  return (
    <main className="container-page py-6 lg:py-8">
      <form onSubmit={submit} className="space-y-5">
        <h1 className="font-display text-3xl font-bold text-ink">{ts.title}</h1>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card title={ts.sections.store}>
            <div className="space-y-4">
              <BiField label={ts.storeName} ar={d.store_name_ar} en={d.store_name_en} maxLength={60} onChange={(l, v) => set(`store_name_${l}`, v)} />
              <TextInput
                label={ts.whatsapp}
                hint={ts.whatsappHint}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]{8,15}"
                required
                value={d.whatsapp_number}
                onChange={(e) => set("whatsapp_number", e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </Card>

          <Card title={ts.sections.currency}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label={ts.currencyCode}
                dir="ltr"
                maxLength={3}
                required
                value={d.currency_code}
                onChange={(e) => set("currency_code", e.target.value.toUpperCase())}
              />
              <TextInput label={ts.currencySymbol} dir="ltr" maxLength={5} required value={d.currency_symbol} onChange={(e) => set("currency_symbol", e.target.value)} />
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-xs font-bold text-ink-soft">{ts.position}</legend>
                <div className="flex flex-wrap gap-2">
                  {(["before", "after"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={d.currency_position === p}
                      onClick={() => set("currency_position", p)}
                      className={`min-h-11 rounded-full px-5 text-sm font-bold transition-colors ${
                        d.currency_position === p ? "bg-primary text-white" : "bg-muted text-ink-soft hover:text-ink"
                      }`}
                    >
                      {ts[p]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="flex items-center justify-between rounded-2xl bg-rose/70 px-4 py-3 sm:col-span-2">
                <span className="text-sm text-ink-soft">{ts.preview}</span>
                <span className="text-xl font-bold text-primary" aria-live="polite">
                  {preview}
                </span>
              </div>
            </div>
          </Card>

          <Card title={ts.sections.delivery}>
            <div className="space-y-4">
              <TextInput
                label={ts.deliveryFee}
                type="number"
                min={0}
                step="0.01"
                dir="ltr"
                required
                value={d.delivery_fee}
                onChange={(e) => set("delivery_fee", e.target.value)}
              />
              <Toggle checked={d.free_delivery_enabled} onChange={(v) => set("free_delivery_enabled", v)} label={ts.promoActive} />
              <TextInput
                label={ts.threshold}
                hint={ts.thresholdHint}
                type="number"
                min={0}
                step="0.01"
                dir="ltr"
                disabled={!d.free_delivery_enabled}
                value={d.free_delivery_threshold}
                onChange={(e) => set("free_delivery_threshold", e.target.value)}
              />
              <BiField label={ts.promoText} ar={d.promo_text_ar} en={d.promo_text_en} maxLength={80} onChange={(l, v) => set(`promo_text_${l}`, v)} />
            </div>
          </Card>

          <Card title={ts.sections.hero}>
            <div className="space-y-4">
              <BiField label={ts.heroBadge} ar={d.hero_badge_ar} en={d.hero_badge_en} maxLength={60} onChange={(l, v) => set(`hero_badge_${l}`, v)} />
              <BiField label={ts.heroTitle} ar={d.hero_title_ar} en={d.hero_title_en} maxLength={120} onChange={(l, v) => set(`hero_title_${l}`, v)} />
              <BiField
                label={ts.heroSubtitle}
                multiline
                ar={d.hero_subtitle_ar}
                en={d.hero_subtitle_en}
                maxLength={300}
                onChange={(l, v) => set(`hero_subtitle_${l}`, v)}
              />
              <div>
                <p className="mb-1.5 text-xs font-bold text-ink-soft">{ts.heroImage}</p>
                <ImageUploader
                  multiple={false}
                  folder="hero"
                  images={d.hero_image_url ? [{ url: d.hero_image_url, storage_path: d.hero_image_path, color_key: null }] : []}
                  onChange={(imgs) => {
                    setSaved(false);
                    setD((x) => ({ ...x, hero_image_url: imgs[0]?.url ?? "", hero_image_path: imgs[0]?.storage_path ?? null }));
                  }}
                />
              </div>
            </div>
          </Card>
        </div>

        <Card title={ts.sections.sizeGuide}>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-bold text-ink-soft">{ts.columns}</p>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {guide.columns.map((c, i) => (
                  <div key={c.key} className="grid grid-cols-2 gap-1.5 rounded-2xl bg-muted/60 p-2">
                    <input
                      aria-label={`${c.key} · ${t.admin.ui.arabic}`}
                      dir="rtl"
                      value={c.label_ar}
                      onChange={(e) => setGuide({ ...guide, columns: guide.columns.map((x, k) => (k === i ? { ...x, label_ar: e.target.value } : x)) })}
                      className={`${inputClass} px-3`}
                    />
                    <input
                      aria-label={`${c.key} · ${t.admin.ui.english}`}
                      dir="ltr"
                      value={c.label_en}
                      onChange={(e) => setGuide({ ...guide, columns: guide.columns.map((x, k) => (k === i ? { ...x, label_en: e.target.value } : x)) })}
                      className={`${inputClass} px-3`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm" dir="ltr">
                <thead className="text-xs text-ink-soft">
                  <tr>
                    <th className="pb-2 text-start font-bold">{t.sizeGuide.size}</th>
                    {guide.columns.map((c) => (
                      <th key={c.key} className="pb-2 text-start font-bold">
                        {locale === "en" ? c.label_en || c.label_ar : c.label_ar || c.label_en}
                      </th>
                    ))}
                    <th className="pb-2" />
                  </tr>
                </thead>
                <tbody>
                  {guide.rows.map((r, i) => (
                    <tr key={i}>
                      {(["size", ...guide.columns.map((c) => c.key)] as string[]).map((k) => (
                        <td key={k} className="py-1 pe-2">
                          <input
                            aria-label={`${k} ${i + 1}`}
                            value={r[k] ?? ""}
                            onChange={(e) => setGuide({ ...guide, rows: guide.rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)) })}
                            className={`${inputClass} px-3 ${k === "size" ? "font-bold" : ""}`}
                          />
                        </td>
                      ))}
                      <td className="py-1">
                        <button
                          type="button"
                          aria-label={`${t.admin.ui.remove} ${r.size}`}
                          onClick={() => setGuide({ ...guide, rows: guide.rows.filter((_, j) => j !== i) })}
                          className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-rose hover:text-primary"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() =>
                setGuide({ ...guide, rows: [...guide.rows, { size: "", ...Object.fromEntries(guide.columns.map((c) => [c.key, ""])) } as (typeof guide.rows)[number]] })
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-bold text-ink hover:border-primary hover:text-primary"
            >
              <Plus className="size-4" />
              {ts.addRow}
            </button>
            <BiField label={ts.note} multiline ar={guide.note_ar} en={guide.note_en} maxLength={300} onChange={(l, v) => setGuide({ ...guide, [`note_${l}`]: v })} />
          </div>
        </Card>

        <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-end gap-3 rounded-3xl border border-border bg-surface/95 p-4 shadow-soft backdrop-blur lg:bottom-4">
          {error && <Notice>{error}</Notice>}
          {saved && !error && (
            <Notice tone="success">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-4" />
                {t.admin.ui.saved}
              </span>
            </Notice>
          )}
          <PrimaryButton type="submit" busy={pending} className="min-w-40">
            {pending && <Loader2 className="size-4 animate-spin" />}
            {pending ? t.admin.ui.saving : t.admin.ui.save}
          </PrimaryButton>
        </div>
      </form>
    </main>
  );
}
