import { AdminProductFormView } from "@/components/admin/AdminProductsView";
export default async function AdminProductEditPage({ params }) {
  const { id } = await params;
  return <AdminProductFormView productId={id} />;
}
