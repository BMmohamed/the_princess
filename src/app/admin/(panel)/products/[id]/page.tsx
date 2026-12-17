import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { getAdminCatalog } from "../data";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { rows, categories } = await getAdminCatalog();
  const row = rows.find((r) => r.id === id);
  if (!row) notFound();
  return <ProductForm categories={categories} initial={row} />;
}
