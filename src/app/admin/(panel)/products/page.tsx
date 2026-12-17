import { ProductsList } from "@/components/admin/ProductsList";
import { getAdminCatalog } from "./data";

export default async function AdminProductsPage() {
  const { rows, products, categories } = await getAdminCatalog();
  const published = new Map(rows.map((r) => [r.id, r.is_published]));
  return <ProductsList products={products.map((p) => ({ ...p, is_published: published.get(p.id) ?? true }))} categories={categories} />;
}
