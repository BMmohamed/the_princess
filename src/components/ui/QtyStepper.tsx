"use client";

import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function QtyStepper({
  value,
  onChange,
  allowZero = false,
  max = 99,
  size = "md",
}: {
  value: number;
  onChange: (n: number) => void;
  /** cart lines: going below 1 removes the line */
  allowZero?: boolean;
  max?: number;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  const lower = allowZero ? 0 : 1;
  const btn = size === "sm" ? "size-8" : "size-11";
  return (
    <div className={`inline-flex items-center rounded-full border border-border bg-surface ${size === "sm" ? "gap-1 p-1" : "gap-2 p-1.5"}`}>
      <button
        type="button"
        aria-label={t.common.decrease}
        onClick={() => onChange(Math.max(lower, value - 1))}
        disabled={value <= lower}
        className={`${btn} grid place-items-center rounded-full bg-muted text-ink transition-colors hover:bg-rose disabled:opacity-40`}
      >
        <Minus className="size-3.5" />
      </button>
      <span className={`text-center font-bold tabular-nums ${size === "sm" ? "w-6 text-sm" : "w-8"}`}>{value}</span>
      <button
        type="button"
        aria-label={t.common.increase}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={`${btn} grid place-items-center rounded-full bg-muted text-ink transition-colors hover:bg-rose disabled:opacity-40`}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
