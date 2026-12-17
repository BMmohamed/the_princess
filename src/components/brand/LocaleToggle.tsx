"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { locales } from "@/lib/i18n";

/** Pill segmented AR / EN switch (matches the design-refs header control). */
export function LocaleToggle({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="radiogroup"
      aria-label={t.common.language}
      dir="ltr"
      className={`inline-flex items-center rounded-full border border-border bg-muted p-1 ${className}`}
    >
      {locales.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLocale(l)}
            className={`min-h-9 min-w-11 rounded-full px-3 text-xs font-bold tracking-wider transition-colors ${
              active ? "bg-primary text-white shadow-soft" : "text-ink-soft hover:text-primary"
            }`}
          >
            {l.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
