"use client";

import Image from "next/image";
import { ArrowLeftRight, MessageSquareText, Shirt } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";

export function GiftSection() {
  const { t } = useI18n();
  return (
    <section className="rounded-4xl border border-border bg-surface p-4 sm:p-6 md:grid md:grid-cols-2 md:items-center md:gap-10 md:p-8">
      <Image
        src="/images/gift-box.webp"
        alt=""
        width={549}
        height={407}
        sizes="(min-width: 768px) 45vw, 100vw"
        className="aspect-[1.35] h-auto w-full rounded-3xl object-cover"
      />
      <div className="px-1 pb-2 pt-5 md:p-0">
        <span className="inline-block rounded-full bg-gold-soft/70 px-3.5 py-1 text-xs font-bold text-ink">{t.home.giftTag}</span>
        <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-ink sm:text-3xl">{t.home.giftTitle}</h2>
        <p className="mt-2.5 text-[15px] leading-7 text-ink-soft">{t.home.giftText}</p>
      </div>
    </section>
  );
}

export function FeatureCards() {
  const { t } = useI18n();
  const items = [
    { icon: Shirt, title: t.home.feature1Title, text: t.home.feature1Text },
    { icon: ArrowLeftRight, title: t.home.feature2Title, text: t.home.feature2Text },
  ];
  return (
    <section className="grid gap-4 md:grid-cols-2">
      {items.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex items-center gap-4 rounded-3xl border border-border bg-surface p-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-rose text-primary">
            <Icon className="size-6" strokeWidth={1.7} />
          </span>
          <div>
            <h3 className="text-[17px] font-bold text-ink">{title}</h3>
            <p className="mt-1 text-sm text-ink-soft">{text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function ConsultCta() {
  const { t } = useI18n();
  const { settings } = useCatalog();
  const href = `https://wa.me/${settings.whatsapp_number}`;
  return (
    <section className="relative overflow-hidden rounded-4xl bg-primary px-6 py-8 text-white sm:px-10 md:py-12">
      <div aria-hidden className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full border border-gold/25" />
      <div aria-hidden className="pointer-events-none absolute -end-6 -top-6 size-36 rounded-full border border-gold/20" />
      <div className="relative md:flex md:items-end md:justify-between md:gap-10">
        <div className="max-w-xl">
          <span className="inline-block rounded-full bg-gold px-3.5 py-1 text-xs font-bold text-ink">{t.home.consultTag}</span>
          <h2 className="mt-3 font-display text-[1.7rem] font-bold leading-snug sm:text-3xl">{t.home.consultTitle}</h2>
          <p className="mt-2.5 text-[15px] leading-7 text-white/80">{t.home.consultText}</p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-full bg-gold px-8 py-3.5 font-bold text-ink transition-opacity hover:opacity-90 md:mt-0 md:w-auto md:shrink-0"
        >
          <MessageSquareText className="size-5" />
          {t.home.consultCta}
        </a>
      </div>
    </section>
  );
}
