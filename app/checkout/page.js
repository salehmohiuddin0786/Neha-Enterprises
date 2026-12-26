import { Suspense } from "react";
import { CheckoutPreviewClient } from "@/components/checkout/CheckoutPreviewClient";

export const metadata = {
  title: "Multi-Step Checkout Preview | NEHA ENTERPRISES",
  description: "Multi-step demonstration checkout preview with validation and zero real payments.",
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-[1440px] mx-auto px-6 py-12 font-label text-muted-text">Loading checkout preview...</div>}>
      <CheckoutPreviewClient />
    </Suspense>
  );
}
