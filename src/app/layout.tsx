import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Amiri, Cormorant_Garamond, IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { StoreOverlays } from "@/components/store/StoreOverlays";
import { CatalogProvider } from "@/lib/catalog/CatalogProvider";
import { getCatalog } from "@/lib/catalog/server";
import { getDictionary, localeDirection, localized } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Arabic display
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

// Arabic UI / body
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

// English display
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

// English UI / body
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { settings }] = await Promise.all([getServerLocale(), getCatalog()]);
  const t = getDictionary(locale);
  const storeName = localized(settings, "store_name", locale) || t.brand.name;
  return {
    metadataBase: siteUrl(),
    title: { default: t.meta.title, template: `%s | ${storeName}` },
    description: t.meta.description,
    applicationName: storeName,
    openGraph: { siteName: storeName, type: "website", locale: locale === "ar" ? "ar_AR" : "en_US" },
  };
}

export const viewport: Viewport = {
  themeColor: "#4D1932",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [locale, catalog] = await Promise.all([getServerLocale(), getCatalog()]);

  return (
    <html
      lang={locale}
      dir={localeDirection[locale]}
      className={`${amiri.variable} ${plexArabic.variable} ${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body>
        <I18nProvider initialLocale={locale}>
          <CatalogProvider products={catalog.products} categories={catalog.categories} settings={catalog.settings}>
            {children}
            <StoreOverlays />
          </CatalogProvider>
        </I18nProvider>
        <Analytics />
      </body>
    </html>
  );
}
