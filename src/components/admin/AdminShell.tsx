"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, FolderTree, LogOut, Settings, ShieldAlert, Shirt, ShoppingBag } from "lucide-react";
import { AlAmiraLogo } from "@/components/brand/AlAmiraLogo";
import { LocaleToggle } from "@/components/brand/LocaleToggle";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/admin/orders", key: "orders", icon: ShoppingBag },
  { href: "/admin/products", key: "products", icon: Shirt },
  { href: "/admin/categories", key: "categories", icon: FolderTree },
  { href: "/admin/settings", key: "settings", icon: Settings },
] as const;

export function AdminShell({
  email,
  userId,
  isAdmin,
  children,
}: {
  email: string;
  userId: string;
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  const signOut = async () => {
    await createClient().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-dvh bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-border bg-surface lg:flex xl:w-72">
        <div className="flex h-20 items-center px-6">
          <Link href="/admin/orders" aria-label={t.brand.name}>
            <AlAmiraLogo size={38} />
          </Link>
        </div>
        <nav aria-label={t.admin.nav.menu} className="flex-1 space-y-1 px-3">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm font-bold transition-colors ${
                  active ? "bg-primary text-white shadow-soft" : "text-ink-soft hover:bg-rose hover:text-primary"
                }`}
              >
                <Icon className="size-5" strokeWidth={1.8} />
                {t.admin.nav[key]}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-border p-4">
          <Link
            href="/"
            target="_blank"
            className="flex min-h-11 items-center gap-2 rounded-2xl px-3 text-sm font-semibold text-ink-soft hover:bg-muted hover:text-ink"
          >
            <ExternalLink className="size-4" />
            {t.admin.nav.viewStore}
          </Link>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="truncate text-xs text-ink-soft" dir="ltr">
              {email}
            </span>
            <LocaleToggle />
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex min-h-11 w-full items-center gap-2 rounded-2xl px-3 text-sm font-semibold text-ink-soft hover:bg-rose hover:text-primary"
          >
            <LogOut className="size-4 rtl:-scale-x-100" />
            {t.admin.signOut}
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        {/* Mobile / tablet top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md lg:hidden">
          <div className="container-page flex h-16 items-center justify-between gap-2">
            <Link href="/admin/orders" aria-label={t.brand.name}>
              <AlAmiraLogo size={34} />
            </Link>
            <div className="flex items-center gap-2">
              <LocaleToggle />
              <Link
                href="/"
                target="_blank"
                aria-label={t.admin.nav.viewStore}
                className="grid size-11 place-items-center rounded-full border border-border bg-surface text-ink-soft hover:bg-rose hover:text-primary"
              >
                <ExternalLink className="size-4" />
              </Link>
              <button
                type="button"
                onClick={signOut}
                aria-label={t.admin.signOut}
                className="grid size-11 place-items-center rounded-full border border-border bg-surface text-ink-soft hover:bg-rose hover:text-primary"
              >
                <LogOut className="size-4 rtl:-scale-x-100" />
              </button>
            </div>
          </div>
        </header>

        {isAdmin ? (
          children
        ) : (
          <main className="container-page py-16">
            <div className="mx-auto max-w-md rounded-4xl border border-border bg-surface p-8 text-center">
              <ShieldAlert className="mx-auto size-10 text-primary" strokeWidth={1.5} />
              <p className="mt-4 font-bold text-ink">{t.admin.notAdmin}</p>
              <p className="mt-2 text-sm text-ink-soft">{t.admin.notAdminHint}</p>
              <code className="mt-4 block break-all rounded-2xl bg-muted px-3 py-2 text-xs text-ink" dir="ltr">
                {userId}
              </code>
            </div>
          </main>
        )}
      </div>

      {/* Mobile bottom nav */}
      {isAdmin && (
        <nav
          aria-label={t.admin.nav.menu}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          <ul className="mx-auto grid max-w-xl grid-cols-4">
            {NAV.map(({ href, key, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-center text-[11px] font-bold leading-tight ${
                      active ? "text-primary" : "text-ink-soft"
                    }`}
                  >
                    <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? "bg-rose" : ""}`}>
                      <Icon className="size-5" strokeWidth={1.8} />
                    </span>
                    {t.admin.nav[key].split(" ")[0]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
