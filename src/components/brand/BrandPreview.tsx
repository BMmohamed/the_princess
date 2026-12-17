"use client";

import { Heart, MessageCircle, Plus, Search, ShoppingBag, ArrowLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { AlAmiraLogo } from "./AlAmiraLogo";
import { LocaleToggle } from "./LocaleToggle";

const palette = [
  { token: "primary", hex: "#4D1932", name: "Burgundy", cls: "bg-primary", dark: true },
  { token: "primary-hover", hex: "#3A1125", name: "Burgundy Deep", cls: "bg-primary-hover", dark: true },
  { token: "gold", hex: "#C8A062", name: "Champagne Gold", cls: "bg-gold", dark: false },
  { token: "background", hex: "#FAF8F5", name: "Ivory Background", cls: "bg-background", dark: false },
  { token: "surface", hex: "#FFFFFF", name: "Card Surface", cls: "bg-surface", dark: false },
  { token: "border", hex: "#EFEAE4", name: "Soft Border", cls: "bg-border", dark: false },
  { token: "muted", hex: "#F3EEE9", name: "Muted Surface", cls: "bg-muted", dark: false },
  { token: "rose", hex: "#F5ECF0", name: "Soft Rose", cls: "bg-rose", dark: false },
  { token: "ink", hex: "#1F181B", name: "Text Primary", cls: "bg-ink", dark: true },
  { token: "ink-soft", hex: "#6B5E63", name: "Text Secondary", cls: "bg-ink-soft", dark: true },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-4xl border border-border bg-surface p-5 shadow-soft sm:p-8">
      <h2 className="mb-6 font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

export function BrandPreview() {
  const { t, locale, dir } = useI18n();
  const price = new Intl.NumberFormat(locale === "ar" ? "ar-TR" : "en-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(1450);

  return (
    <div className="min-h-dvh">
      {/* Header mock: logo, favorites, bag, locale (no currency switcher) */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-3 md:h-20">
          <AlAmiraLogo size={40} />
          <div className="flex items-center gap-2">
            <LocaleToggle />
            <button
              type="button"
              aria-label={t.common.favorites}
              className="grid size-11 place-items-center rounded-full border border-border bg-surface text-primary transition-colors hover:bg-rose"
            >
              <Heart className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label={t.common.bag}
              className="relative grid size-11 place-items-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover"
            >
              <ShoppingBag className="size-5" strokeWidth={1.75} />
              <span className="absolute -top-1 -end-1 grid size-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-ink">
                2
              </span>
            </button>
          </div>
        </div>
        <div className="container-page pb-3 md:hidden">
          <label className="flex h-12 items-center gap-2 rounded-full border border-border bg-muted px-4 text-ink-soft">
            <Search className="size-4" />
            <input className="w-full bg-transparent text-sm outline-none placeholder:text-ink-soft" placeholder={t.common.search} />
          </label>
        </div>
      </header>

      <main className="container-page space-y-6 py-8 md:space-y-8 md:py-12">
        {/* Intro */}
        <div className="rounded-4xl bg-rose px-6 py-10 text-center sm:px-10 md:py-14">
          <p className="eyebrow text-gold">{t.preview.eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-primary sm:text-5xl lg:text-6xl">{t.preview.title}</h1>
          <p className="mx-auto mt-4 max-w-xl text-ink-soft">{t.preview.intro}</p>
          <p className="mt-4 text-xs text-ink-soft">
            {t.preview.direction}: <span className="font-semibold text-ink">{dir.toUpperCase()}</span> · lang=
            <span className="font-semibold text-ink">{locale}</span>
          </p>
        </div>

        {/* Logo */}
        <Section title={t.preview.logoSection}>
          <div className="grid gap-4 md:grid-cols-3">
            <figure className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-background p-8">
              <AlAmiraLogo size={52} />
              <figcaption className="text-xs text-ink-soft">{t.preview.logoLight}</figcaption>
            </figure>
            <figure className="flex flex-col items-center justify-center gap-4 rounded-3xl bg-primary p-8">
              <AlAmiraLogo variant="dark" size={52} />
              <figcaption className="text-xs text-white/70">{t.preview.logoDark}</figcaption>
            </figure>
            <figure className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-border bg-rose p-8">
              <div className="flex items-end gap-4">
                <AlAmiraLogo markOnly size={96} />
                <AlAmiraLogo markOnly size={56} />
                <AlAmiraLogo markOnly size={32} />
              </div>
              <figcaption className="text-xs text-ink-soft">{t.preview.logoMark}</figcaption>
            </figure>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex justify-center rounded-3xl border border-border bg-background p-10">
              <AlAmiraLogo layout="stacked" size={56} />
            </div>
            <div className="flex justify-center rounded-3xl bg-primary p-10">
              <AlAmiraLogo layout="stacked" variant="dark" size={56} />
            </div>
          </div>
        </Section>

        {/* Palette */}
        <Section title={t.preview.paletteSection}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {palette.map((c) => (
              <div key={c.token} className="overflow-hidden rounded-3xl border border-border bg-surface">
                <div className={`${c.cls} h-24 border-b border-border`} />
                <div className="p-3" dir="ltr">
                  <p className="text-sm font-semibold text-ink">{c.name}</p>
                  <p className="mt-0.5 font-mono text-xs text-ink-soft">
                    {c.hex} · <span className="text-primary">{c.token}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Typography */}
        <Section title={t.preview.typeSection}>
          <div className="grid gap-8 lg:grid-cols-2">
            {(["ar", "en"] as const).map((l) => (
              <div key={l} lang={l} dir={l === "ar" ? "rtl" : "ltr"} className="space-y-4 rounded-3xl border border-border bg-background p-6">
                <p className="eyebrow text-gold">
                  {l === "ar" ? "Amiri · IBM Plex Sans Arabic" : "Cormorant Garamond · Plus Jakarta Sans"}
                </p>
                <p className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
                  {l === "ar" ? "أناقة هادئة بتفاصيل راقية." : "Quiet elegance, refined detail."}
                </p>
                <p className="font-display text-3xl font-bold text-ink">{l === "ar" ? "وصل حديثاً" : "New arrivals"}</p>
                <p className="font-display text-2xl text-primary">{l === "ar" ? "تفاصيل القطعة" : "Piece details"}</p>
                <p className="font-sans text-base leading-relaxed text-ink-soft">
                  {l === "ar"
                    ? "قصّات عصرية محتشمة من الكتان والحرير الطبيعي، مصممة لإطلالة يومية ومناسباتك الخاصة."
                    : "Modern, modest cuts in natural linen and silk, designed for everyday wear and your special occasions."}
                </p>
                <p className="font-sans text-sm font-semibold text-ink">{l === "ar" ? "فستان كتان ميدي" : "Linen Midi Dress"}</p>
                <p className="font-sans text-xs text-ink-soft">
                  {l === "ar" ? "تشكيلة الربيع والصيف · قصّة محتشمة" : "Spring/Summer collection · Modest cut"}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Components */}
        <Section title={t.preview.componentsSection}>
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div className="space-y-6">
              <div>
                <p className="font-display text-3xl font-bold text-ink sm:text-4xl">{t.preview.sampleDisplay}</p>
                <p className="mt-2 text-ink-soft">{t.preview.sampleBody}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {t.preview.chips.map((chip, i) => (
                  <span
                    key={chip}
                    className={`inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold ${
                      i === 0 ? "border-primary bg-primary text-white" : "border-border bg-surface text-ink"
                    }`}
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white transition-colors hover:bg-primary-hover">
                  {t.preview.primaryCta}
                  <ArrowLeft className="size-4 ltr:-scale-x-100" />
                </button>
                <button className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-6 font-semibold text-ink transition-opacity hover:opacity-90">
                  <MessageCircle className="size-4" />
                  {t.preview.whatsappCta}
                </button>
              </div>
            </div>

            {/* Product card sample */}
            <article className="mx-auto w-full max-w-[320px]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-muted to-rose">
                <span className="absolute top-3 start-3 rounded-full bg-surface px-3 py-1 text-xs font-bold text-ink" dir="ltr">
                  S-XL
                </span>
                <div className="absolute inset-0 grid place-items-center opacity-30">
                  <AlAmiraLogo markOnly size={72} variant="dark" />
                </div>
                <button
                  aria-label="+"
                  className="absolute bottom-3 end-3 grid size-11 place-items-center rounded-full bg-surface text-ink shadow-soft transition-colors hover:bg-primary hover:text-white"
                >
                  <Plus className="size-5" />
                </button>
              </div>
              <h3 className="mt-3 font-semibold text-ink">{locale === "ar" ? "فستان كتان ميدي" : "Linen Midi Dress"}</h3>
              <p className="mt-1 font-bold text-primary">{price}</p>
            </article>
          </div>
        </Section>
      </main>

      {/* Footer sample (dark logo variant, no currency switcher) */}
      <footer className="mt-8 bg-primary text-white">
        <div className="container-page flex flex-col items-start gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
          <AlAmiraLogo variant="dark" size={44} />
          <p className="text-sm text-white/70">© 2026 {t.brand.name} · {t.brand.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
