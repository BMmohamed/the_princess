"use client";

import { useState } from "react";
import { Ruler, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { recommendSize } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { localized } from "@/lib/i18n";
import { useUi } from "@/stores/ui";
import { Sheet } from "@/components/ui/Sheet";

/** Interactive size guide: table + measurement-based recommendation; can select the size in the opener. */
export function SizeGuideModal() {
  const { t, locale } = useI18n();
  const { settings } = useCatalog();
  const guide = settings.size_guide;
  const colLabel = (key: string) => {
    const c = guide.columns.find((x) => x.key === key);
    return (c && localized(c, "label", locale)) || key;
  };
  const hasCol = (key: string) => guide.columns.some((c) => c.key === key);
  const open = useUi((s) => s.sizeGuideOpen);
  const ctx = useUi((s) => s.sizeGuide);
  const available = ctx?.available ?? [];
  const onPick = ctx?.onPick;
  const close = useUi((s) => s.close);
  const [m, setM] = useState({ bust: "", waist: "", hip: "" });
  const rec = recommendSize(guide.rows, { bust: Number(m.bust) || undefined, waist: Number(m.waist) || undefined, hip: Number(m.hip) || undefined });
  const recAvailable = rec && available.includes(rec);

  const inputs = (["bust", "waist", "hip"] as const).filter(hasCol).map((key) => ({ key, label: colLabel(key) }));

  return (
    <Sheet
      open={open}
      onClose={() => close("sizeGuideOpen")}
      variant="modal"
      wide
      title={t.sizeGuide.title}
      icon={<Ruler className="size-6 text-primary" strokeWidth={1.8} />}
    >
      <div className="space-y-5 p-5">
        <p className="text-sm text-ink-soft">{t.sizeGuide.intro}</p>

        <div className="overflow-hidden rounded-3xl border border-border">
          <table className="w-full text-center text-sm">
            <thead className="bg-muted text-ink">
              <tr>
                <th className="py-3 font-bold">{t.sizeGuide.size}</th>
                {guide.columns.map((c, i) => (
                  <th key={c.key} className={`py-3 font-bold ${i >= 3 ? "hidden sm:table-cell" : ""}`}>
                    {localized(c, "label", locale) || c.key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border" dir="ltr">
              {guide.rows.map((r) => {
                const hl = r.size === rec;
                return (
                  <tr key={r.size} className={hl ? "bg-rose font-bold text-primary" : available.includes(r.size) ? "text-ink" : "text-ink-soft/50"}>
                    <td className="py-3 font-bold">{r.size}</td>
                    {guide.columns.map((c, i) => (
                      <td key={c.key} className={`py-3 ${i >= 3 ? "hidden sm:table-cell" : ""}`}>
                        {r[c.key]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="rounded-3xl bg-muted/70 p-4">
          <p className="mb-3 text-sm font-bold text-ink">{t.sizeGuide.yourMeasurements}</p>
          <div className={`grid gap-2.5 ${inputs.length === 3 ? "grid-cols-3" : inputs.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
            {inputs.map((i) => (
              <label key={i.key} className="block">
                <span className="mb-1 block text-xs text-ink-soft">{i.label}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={60}
                  max={160}
                  dir="ltr"
                  value={m[i.key]}
                  onChange={(e) => setM({ ...m, [i.key]: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-surface px-3 py-2.5 text-center text-sm font-bold text-ink outline-none focus:border-gold"
                />
              </label>
            ))}
          </div>
          {rec && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface p-3">
              <span className="flex items-center gap-2 text-sm text-ink">
                <Sparkles className="size-4 text-gold" />
                {t.sizeGuide.recommended}: <strong className="text-lg text-primary" dir="ltr">{rec}</strong>
              </span>
              {onPick && recAvailable && (
                <button
                  type="button"
                  onClick={() => {
                    onPick(rec);
                    close("sizeGuideOpen");
                  }}
                  className="min-h-10 rounded-full bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
                >
                  {t.sizeGuide.choose}
                </button>
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-ink-soft">{localized(guide, "note", locale) || t.sizeGuide.tip}</p>
      </div>
    </Sheet>
  );
}
