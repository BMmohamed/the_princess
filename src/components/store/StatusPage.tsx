"use client";

import Link from "next/link";
import { RotateCcw, Store } from "lucide-react";
import { AlAmiraEmblem } from "@/components/brand/AlAmiraLogo";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

/** Branded full-page state (404 / error) with a Back-to-Store CTA. */
export function StatusPage({ kind, onRetry }: { kind: "notFound" | "error"; onRetry?: () => void }) {
  const { t } = useI18n();
  const s = t.states;
  const title = kind === "notFound" ? s.notFoundTitle : s.errorTitle;
  const text = kind === "notFound" ? s.notFoundText : s.errorText;

  return (
    <>
      <SiteHeader showSearch={false} />
      <main className="container-page flex min-h-[60vh] items-center justify-center py-14">
        <div className="w-full max-w-lg rounded-3xl border border-border bg-surface px-6 py-12 text-center shadow-soft sm:px-10">
          <AlAmiraEmblem size={72} title="" className="mx-auto" />
          {kind === "notFound" && (
            <p className="mt-6 font-display text-5xl font-bold text-gold" dir="ltr">
              {s.notFoundCode}
            </p>
          )}
          <h1 className="mt-4 font-display text-3xl font-bold text-ink">{title}</h1>
          <p className="mx-auto mt-3 max-w-sm leading-relaxed text-ink-soft">{text}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Store className="size-4" aria-hidden />
              {s.backToStore}
            </Link>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-muted px-7 font-bold text-ink transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <RotateCcw className="size-4" aria-hidden />
                {s.retry}
              </button>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
