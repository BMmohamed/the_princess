"use client";

import Image from "next/image";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";
import { localized } from "@/lib/i18n";

export function HomeHero() {
  const { t, locale } = useI18n();
  const { settings: s } = useCatalog();
  const badge = localized(s, "hero_badge", locale) || t.home.heroBadge;
  const title = localized(s, "hero_title", locale) || t.home.heroTitle;
  const text = localized(s, "hero_subtitle", locale) || t.home.heroText;
  const note = s.free_delivery_enabled ? localized(s, "promo_text", locale) : "";
  return (
    <section className="overflow-hidden rounded-4xl border border-border bg-rose/60 md:grid md:grid-cols-2 md:items-stretch">
      <div className="relative md:order-last">
        <Image
          src={s.hero_image_url || "/images/hero.webp"}
          alt=""
          width={608}
          height={385}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-[1.55] h-auto w-full object-cover md:aspect-auto md:h-full"
        />
        <span className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm">
          <Sparkles className="size-3.5" />
          {badge}
        </span>
      </div>
      <div className="flex flex-col justify-center px-5 py-6 sm:px-8 md:py-12 lg:px-12">
        <h1 className="font-display text-[2rem] font-bold leading-[1.25] text-ink sm:text-4xl lg:text-5xl">{title}</h1>
        <p className="mt-3 max-w-md text-[15px] leading-7 text-ink-soft lg:text-base">{text}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 md:justify-start md:gap-6">
          <a
            href="#collection"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 font-bold text-white shadow-soft transition-colors hover:bg-primary-hover"
          >
            {t.home.heroCta}
            <ArrowLeft className="size-4 ltr:-scale-x-100" />
          </a>
          {note && <span className="text-sm font-semibold text-ink">{note}</span>}
        </div>
      </div>
    </section>
  );
}
