import { Suspense } from "react";
import { TrackOrderClient } from "@/components/orders/TrackOrderClient";

export const metadata = {
  title: "Track Demo Order | NEHA ENTERPRISES",
  description: "Track local demonstration orders, preview status workflows and printable summaries.",
};

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="max-w-[1200px] mx-auto px-6 py-12 font-label text-muted-text">Loading order tracker...</div>}>
      <TrackOrderClient />
    </Suspense>
  );
}
