"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";

type Props = {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** drawer: bottom sheet on mobile, side drawer on md+. modal: bottom sheet on mobile, centered dialog on md+. */
  variant?: "drawer" | "modal";
  wide?: boolean;
};

export function Sheet({ open, onClose, title, icon, children, footer, variant = "drawer", wide }: Props) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const panelPos =
    variant === "drawer"
      ? "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-4xl md:inset-y-0 md:end-0 md:start-auto md:max-h-none md:w-[440px] md:rounded-none md:rounded-s-4xl"
      : `inset-x-0 bottom-0 max-h-[92dvh] rounded-t-4xl md:inset-x-auto md:bottom-auto md:start-1/2 md:top-1/2 md:max-h-[88dvh] md:w-full ${wide ? "md:max-w-2xl" : "md:max-w-lg"} md:-translate-y-1/2 md:rounded-4xl ltr:md:-translate-x-1/2 rtl:md:translate-x-1/2`;

  const enter =
    variant === "drawer"
      ? open
        ? "translate-y-0 md:translate-x-0"
        : "translate-y-full md:translate-y-0 ltr:md:translate-x-full rtl:md:-translate-x-full"
      : open
        ? "translate-y-0 md:opacity-100"
        : "translate-y-full md:translate-y-[-40%] md:opacity-0";

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`absolute flex flex-col bg-surface shadow-2xl transition-all duration-300 ease-out ${panelPos} ${enter}`}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border md:hidden" />
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
            {icon}
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="grid size-11 place-items-center rounded-full bg-muted text-ink transition-colors hover:bg-rose"
          >
            <X className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="border-t border-border bg-background/60 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">{footer}</div>}
      </div>
    </div>
  );
}
