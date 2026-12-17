"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/i18n";
import type { Category } from "@/lib/catalog";
import { deleteCategory, reorderCategories, saveCategory } from "@/app/admin/(panel)/categories/actions";
import { Card, inputClass, Notice, Toggle } from "./ui";

type Draft = { id: string | null; slug: string; name_ar: string; name_en: string; is_active: boolean };
const empty: Draft = { id: null, slug: "", name_ar: "", name_en: "", is_active: true };

export function CategoriesManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  const { t, locale } = useI18n();
  const tc = t.admin.categoriesPage;
  const router = useRouter();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(tc.errors[(res.error ?? "unknown") as keyof typeof tc.errors] ?? tc.errors.unknown);
      else after?.();
      router.refresh();
    });
  };

  const move = (i: number, d: -1 | 1) => {
    const ids = categories.map((c) => c.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderCategories(ids));
  };

  const form = (draft: Draft) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveCategory(draft), () => setEditing(null));
      }}
      className="grid gap-2 rounded-2xl bg-muted/60 p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center"
    >
      <input
        aria-label={`${tc.name} · ${t.admin.ui.arabic}`}
        placeholder={`${tc.name} (AR)`}
        dir="rtl"
        required
        maxLength={60}
        value={draft.name_ar}
        onChange={(e) => setEditing({ ...draft, name_ar: e.target.value })}
        className={inputClass}
      />
      <input
        aria-label={`${tc.name} · ${t.admin.ui.english}`}
        placeholder={`${tc.name} (EN)`}
        dir="ltr"
        maxLength={60}
        value={draft.name_en}
        onChange={(e) => {
          const name_en = e.target.value;
          const auto = !draft.id && (draft.slug === "" || draft.slug === slug(draft.name_en));
          setEditing({ ...draft, name_en, slug: auto ? slug(name_en) : draft.slug });
        }}
        className={inputClass}
      />
      <input
        aria-label={tc.slug}
        placeholder={tc.slug}
        dir="ltr"
        required
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        value={draft.slug}
        onChange={(e) => setEditing({ ...draft, slug: e.target.value.toLowerCase() })}
        className={inputClass}
      />
      <div className="flex items-center gap-2">
        <Toggle compact checked={draft.is_active} onChange={(v) => setEditing({ ...draft, is_active: v })} label={tc.active} />
        <button
          type="submit"
          disabled={pending}
          aria-label={t.admin.ui.save}
          className="grid size-11 place-items-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        </button>
        <button
          type="button"
          onClick={() => setEditing(null)}
          aria-label={t.admin.ui.cancel}
          className="grid size-11 place-items-center rounded-full border border-border text-ink-soft hover:text-primary"
        >
          <X className="size-4" />
        </button>
      </div>
    </form>
  );

  return (
    <main className="container-page max-w-4xl py-6 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">{tc.title}</h1>
        <button
          type="button"
          onClick={() => setEditing({ ...empty })}
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white shadow-soft hover:bg-primary-hover"
        >
          <Plus className="size-4" />
          {tc.add}
        </button>
      </div>

      <div className="mt-5 space-y-3">
        {error && <Notice>{error}</Notice>}
        {editing && !editing.id && <Card>{form(editing)}</Card>}

        <Card>
          <ul className="divide-y divide-border">
            {categories.map((c, i) => (
              <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                {editing?.id === c.id ? (
                  form(editing)
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-label={`${t.admin.ui.moveUp}: ${c.name_ar}`}
                        disabled={i === 0 || pending}
                        onClick={() => move(i, -1)}
                        className="grid h-6 w-11 place-items-center text-ink-soft hover:text-primary disabled:opacity-30"
                      >
                        <ArrowUp className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${t.admin.ui.moveDown}: ${c.name_ar}`}
                        disabled={i === categories.length - 1 || pending}
                        onClick={() => move(i, 1)}
                        className="grid h-6 w-11 place-items-center text-ink-soft hover:text-primary disabled:opacity-30"
                      >
                        <ArrowDown className="size-4" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-ink">{localized(c, "name", locale)}</p>
                      <p className="text-xs text-ink-soft">
                        <span dir={locale === "ar" ? "ltr" : "rtl"}>{locale === "ar" ? c.name_en : c.name_ar}</span>
                        {" · "}
                        <span dir="ltr">/{c.slug}</span>
                        {" · "}
                        {tc.products.replace("{n}", String(counts[c.slug] ?? 0))}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${c.is_active ? "bg-rose text-primary" : "bg-muted text-ink-soft"}`}>
                      {c.is_active ? tc.active : tc.inactive}
                    </span>
                    <Toggle
                      compact
                      checked={c.is_active}
                      onChange={(v) => run(() => saveCategory({ ...c, is_active: v }))}
                      label={`${tc.active}: ${c.name_ar}`}
                    />
                    <button
                      type="button"
                      aria-label={`${t.admin.ui.edit}: ${c.name_ar}`}
                      onClick={() => setEditing({ id: c.id, slug: c.slug, name_ar: c.name_ar, name_en: c.name_en, is_active: c.is_active })}
                      className="grid size-11 place-items-center rounded-full border border-border text-ink-soft hover:text-primary"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${t.admin.ui.delete}: ${c.name_ar}`}
                      disabled={pending}
                      onClick={() => {
                        if ((counts[c.slug] ?? 0) > 0) return setError(tc.errors.in_use);
                        if (window.confirm(tc.deleteConfirm.replace("{name}", c.name_ar))) run(() => deleteCategory(c.id));
                      }}
                      className="grid size-11 place-items-center rounded-full border border-border text-ink-soft hover:border-primary hover:text-primary"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </main>
  );
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
