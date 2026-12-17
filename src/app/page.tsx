import type { Metadata } from "next";
import { SiteHeader } from "@/components/store/SiteHeader";
import { HomeHero } from "@/components/store/HomeHero";
import { Collection } from "@/components/store/Collection";
import { ConsultCta, FeatureCards, GiftSection } from "@/components/store/HomeSections";
import { SiteFooter } from "@/components/store/SiteFooter";
import { getCatalog } from "@/lib/catalog/server";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary, localized } from "@/lib/i18n";
import { clip } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { settings }] = await Promise.all([getServerLocale(), getCatalog()]);
  const t = getDictionary(locale);
  const storeName = localized(settings, "store_name", locale) || t.brand.name;
  const heroTitle = localized(settings, "hero_title", locale) || t.home.heroTitle;
  const description = clip(localized(settings, "hero_subtitle", locale) || t.meta.description);
  const title = `${storeName} — ${heroTitle}`;
  const images = [{ url: settings.hero_image_url || "/images/hero.webp", alt: heroTitle }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { title, description, url: "/", siteName: storeName, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="container-page space-y-8 pt-5 md:space-y-12 md:pt-8">
        <HomeHero />
        <Collection />
        <div id="quality" className="scroll-mt-28 space-y-4">
          <GiftSection />
          <FeatureCards />
        </div>
        <ConsultCta />
      </main>
      <SiteFooter />
    </>
  );
}
