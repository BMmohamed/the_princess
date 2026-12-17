import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminCatalog } from "../data";

export default async function NewProductPage() {
  const { categories } = await getAdminCatalog();
  return <ProductForm categories={categories} />;
}
