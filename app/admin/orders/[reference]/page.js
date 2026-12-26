import { AdminOrderDetailView } from "@/components/admin/AdminOrdersView";
export default async function Page({ params }) {
  const { reference } = await params;
  return <AdminOrderDetailView reference={reference} />;
}
