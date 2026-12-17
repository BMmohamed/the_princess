"use client";

import { useId } from "react";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const inputClass =
  "w-full rounded-2xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-gold focus-visible:ring-2 focus-visible:ring-gold/30 disabled:bg-muted disabled:text-ink-soft";

export function Card({ title, children, actions }: { title?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-xl font-bold text-ink">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-ink-soft">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-[11px] leading-5 text-ink-soft">{hint}</p>}
    </div>
  );
}

export function TextInput({ label, hint, ...props }: { label: string; hint?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label} hint={hint}>{(id) => <input id={id} className={inputClass} {...props} />}</Field>;
}

/** Paired Arabic (RTL) and English (LTR) inputs for one bilingual field. */
export function BiField({
  label,
  ar,
  en,
  onChange,
  multiline,
  maxLength,
}: {
  label: string;
  ar: string;
  en: string;
  onChange: (lang: "ar" | "en", value: string) => void;
  multiline?: boolean;
  maxLength?: number;
}) {
  const { t } = useI18n();
  const arId = useId();
  const enId = useId();
  const Tag = multiline ? "textarea" : "input";
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-bold text-ink-soft">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="relative" dir="rtl">
          <label htmlFor={arId} className="sr-only">{`${label} · ${t.admin.ui.arabic}`}</label>
          <Tag
            id={arId}
            dir="rtl"
            lang="ar"
            rows={multiline ? 3 : undefined}
            maxLength={maxLength}
            value={ar}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange("ar", e.target.value)}
            className={`${inputClass} pe-12`}
          />
          <span className="pointer-events-none absolute end-3 top-2.5 rounded-full bg-muted px-1.5 text-[10px] font-bold text-ink-soft">AR</span>
        </div>
        <div className="relative" dir="ltr">
          <label htmlFor={enId} className="sr-only">{`${label} · ${t.admin.ui.english}`}</label>
          <Tag
            id={enId}
            dir="ltr"
            lang="en"
            rows={multiline ? 3 : undefined}
            maxLength={maxLength}
            value={en}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange("en", e.target.value)}
            className={`${inputClass} pe-12`}
          />
          <span className="pointer-events-none absolute end-3 top-2.5 rounded-full bg-muted px-1.5 text-[10px] font-bold text-ink-soft">EN</span>
        </div>
      </div>
    </fieldset>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
  compact,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
  compact?: boolean;
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={compact ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
          checked ? "bg-primary" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[inset-inline-start] ${checked ? "start-6" : "start-1"}`}
        />
      </button>
      {!compact && (
        <span className="min-w-0">
          <span className="block text-sm font-bold text-ink">{label}</span>
          {hint && <span className="mt-0.5 block text-xs leading-5 text-ink-soft">{hint}</span>}
        </span>
      )}
    </label>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl px-4 py-2.5 text-sm font-semibold ${tone === "error" ? "bg-rose text-primary" : "bg-muted text-ink"}`}
    >
      {children}
    </p>
  );
}

export function PrimaryButton({ busy, children, ...props }: { busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-soft transition-colors hover:bg-primary-hover disabled:opacity-60 ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}
