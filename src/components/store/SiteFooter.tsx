"use client";

import Link from "next/link";
import { AlAmiraLogo } from "@/components/brand/AlAmiraLogo";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useCatalog } from "@/lib/catalog/CatalogProvider";

export function SiteFooter() {
  const { t } = useI18n();
  const { settings } = useCatalog();
  const links = [
    { href: "/#collection", label: t.footer.collection },
    { href: "/#quality", label: t.footer.quality },
    { href: `https://wa.me/${settings.whatsapp_number}`, label: t.footer.contact, external: true },
  ];
  return (
    <footer className="mt-12 bg-primary pb-28 text-white md:pb-10">
      <div className="container-page py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <AlAmiraLogo variant="dark" size={44} />
          <nav className="flex flex-wrap gap-x-7 gap-y-3 text-sm font-bold">
            {links.map((l) =>
              l.external ? (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-gold">
                  {l.label}
                </a>
              ) : (
                <Link key={l.label} href={l.href} className="transition-colors hover:text-gold">
                  {l.label}
                </Link>
              ),
            )}
          </nav>
        </div>
        <div className="mt-8 border-t border-white/10 pt-6 text-sm text-white/70">
          © 2026 {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
