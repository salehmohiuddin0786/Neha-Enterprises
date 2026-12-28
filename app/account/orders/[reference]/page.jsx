import { AccountOrderDetailClient } from "@/components/account/AccountOrderDetailClient";
export const metadata = { title: "Order Details | NEHA ENTERPRISES" };
export default async function AccountOrderDetailPage({ params }) {
  const { reference } = await params;
  return <AccountOrderDetailClient reference={reference} />;
}
