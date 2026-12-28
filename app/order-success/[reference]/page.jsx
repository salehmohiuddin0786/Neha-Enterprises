import { OrderSuccessClient } from "@/components/orders/OrderSuccessClient";

export const metadata = {
  title: "Demo Order Confirmation | NEHA ENTERPRISES",
  description: "Local demonstration order confirmation preview. No payment collected.",
};

export default async function OrderSuccessPage({ params }) {
  const { reference } = await params;
  return <OrderSuccessClient reference={reference} />;
}
