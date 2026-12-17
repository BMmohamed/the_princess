import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog/server";
import { getServerLocale } from "@/lib/i18n/server";
import { localized } from "@/lib/i18n";
import { ProductView } from "@/components/store/ProductView";

type Params = { params: Promise<{ slug: string }> };

async function findProduct(slug: string) {
  const { products } = await getCatalog();
  return products.find((p) => p.slug === slug);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const product = await findProduct((await params).slug);
  if (!product) return {};
  const locale = await getServerLocale();
  return { title: `${localized(product, "name", locale)} · ${locale === "ar" ? "الأميرة" : "Al-Amira"}` };
}

export default async function ProductPage({ params }: Params) {
  const product = await findProduct((await params).slug);
  if (!product) notFound();
  return <ProductView product={product} />;
}
