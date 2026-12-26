import { AdminProductDetailView } from "@/components/admin/AdminProductsView";
export default async function AdminProductDetailPage({ params }) {
  const { id } = await params;
  return <AdminProductDetailView productId={id} />;
}
