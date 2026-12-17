"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole } from "lucide-react";
import { AlAmiraLogo } from "@/components/brand/AlAmiraLogo";
import { LocaleToggle } from "@/components/brand/LocaleToggle";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";

const field =
  "w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/70 focus:border-gold";

export function AdminLogin() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(false);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(true);
      setBusy(false);
      return;
    }
    router.replace("/admin/orders");
    router.refresh();
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <AlAmiraLogo size={40} />
          <LocaleToggle />
        </div>
        <form onSubmit={submit} className="space-y-3 rounded-4xl border border-border bg-surface p-6 shadow-soft">
          <h1 className="mb-2 flex items-center gap-2 font-display text-2xl font-bold text-ink">
            <LockKeyhole className="size-5 text-primary" />
            {t.admin.title}
          </h1>
          <input
            className={field}
            type="email"
            autoComplete="username"
            dir="ltr"
            placeholder={t.admin.email}
            aria-label={t.admin.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className={field}
            type="password"
            autoComplete="current-password"
            dir="ltr"
            placeholder={t.admin.password}
            aria-label={t.admin.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="rounded-2xl bg-rose px-3 py-2 text-xs text-primary">{t.admin.signInError}</p>}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {busy ? t.admin.signingIn : t.admin.signIn}
          </button>
        </form>
      </div>
    </main>
  );
}
