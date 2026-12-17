"use client";

import "./globals.css";

/** Last-resort boundary (root layout failed, e.g. catalog unavailable): no providers, so both languages are shown. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="flex min-h-screen items-center justify-center bg-background p-6 font-sans text-ink">
        <div className="w-full max-w-lg rounded-3xl border border-border bg-surface px-6 py-12 text-center shadow-soft">
          <p className="font-display text-4xl font-bold text-primary">الأميرة</p>
          <p className="mt-1 text-xs tracking-[0.3em] text-gold" dir="ltr">
            AL-AMIRA
          </p>
          <h1 className="mt-8 text-2xl font-bold">حدث خطأ غير متوقع</h1>
          <p className="mt-1 text-ink-soft" dir="ltr" lang="en">
            Something went wrong
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={reset}
              className="min-h-12 rounded-full border border-border bg-muted px-7 font-bold text-ink hover:border-primary/40"
            >
              إعادة المحاولة · Try again
            </button>
            {/* Full reload on purpose: the root layout must re-render. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-7 font-bold text-white hover:bg-primary-hover">
              العودة للمتجر · Back to Store
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
