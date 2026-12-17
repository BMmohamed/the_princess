import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog/server";
import { getServerLocale } from "@/lib/i18n/server";
import { getDictionary, localized } from "@/lib/i18n";
import { formatPrice } from "@/lib/catalog";
import { clip } from "@/lib/site";
import { ProductView } from "@/components/store/ProductView";

type Params = { params: Promise<{ slug: string }> };

async function findProduct(slug: string) {
  const { products } = await getCatalog();
  return products.find((p) => p.slug === slug);
}

const decode = (slug: string) => {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = decode((await params).slug);
  const [product, locale, { settings }] = await Promise.all([findProduct(slug), getServerLocale(), getCatalog()]);
  if (!product) return {};
  const storeName = localized(settings, "store_name", locale) || getDictionary(locale).brand.name;
  const name = localized(product, "name", locale);
  const title = `${name} — ${formatPrice(product.price, locale, settings)} | ${storeName}`;
  const description = clip(
    localized(product, "description", locale) || localized(product, "subtitle", locale) || getDictionary(locale).meta.description,
  );
  const url = `/products/${product.slug}`;
  const images = (product.images.length ? product.images.slice(0, 4).map((i) => i.url) : [product.image]).map((u) => ({ url: u, alt: name }));
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: storeName, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

export default async function ProductPage({ params }: Params) {
  const product = await findProduct(decode((await params).slug));
  if (!product) notFound();
  return <ProductView product={product} />;
}
