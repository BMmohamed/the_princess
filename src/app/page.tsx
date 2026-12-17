import { SiteHeader } from "@/components/store/SiteHeader";
import { HomeHero } from "@/components/store/HomeHero";
import { Collection } from "@/components/store/Collection";
import { ConsultCta, FeatureCards, GiftSection } from "@/components/store/HomeSections";
import { SiteFooter } from "@/components/store/SiteFooter";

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
