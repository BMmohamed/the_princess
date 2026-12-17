import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog/server";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { products } = await getCatalog();
  const now = new Date();
  return [
    { url: new URL("/", base).toString(), lastModified: now, changeFrequency: "daily", priority: 1 },
    ...products.map((p) => ({
      url: new URL(`/products/${encodeURIComponent(p.slug)}`, base).toString(),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
