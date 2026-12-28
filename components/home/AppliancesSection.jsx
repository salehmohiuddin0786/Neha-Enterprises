"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { useStore } from "@/hooks/useStore";

export function AppliancesSection() {
  const { showToast } = useStore();

  return (
    <section
      id="appliances-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-16"
    >
      <ScrollReveal>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
              Make Home Feel Smarter.
            </h2>
            <p className="font-body text-body-md sm:text-body-lg text-muted-text mt-1">
              Modern home environments powered by connected refrigerators, ACs, TVs
              &amp; washers.
            </p>
          </div>
          <Link
            href="/categories/home-appliances"
            className="self-start sm:self-auto px-6 py-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md hover:bg-deep-charcoal/90 transition-colors shrink-0"
          >
            Explore Home Appliances →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-outline-variant group">
            <img
              src="/images/stitch/stitch-04-d3e3d928c6ba.jpg"
              alt="Modern Kitchen with Smart Refrigerator"
              className="w-full h-64 sm:h-80 lg:h-[420px] object-cover group-hover:scale-105 transition-transform duration-card-zoom"
            />
            <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 rounded-DEFAULT bg-surface/90 backdrop-blur-md p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-headline text-headline-sm sm:text-headline-md text-on-surface">
                  Smart Kitchen &amp; Refrigerators
                </h3>
                <p className="font-body text-body-sm text-muted-text hidden sm:block">
                  Click hotspots in full view to inspect capacities &amp; inverter specs.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  showToast("Hotspot: French Door Inverter Fridge — ₹84,990* Sample")
                }
                className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90 transition-colors shrink-0"
              >
                Inspect
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-4 sm:gap-5">
            <Link
              href="/categories/home-appliances/air-conditioners"
              className="relative rounded-xl overflow-hidden border border-outline-variant group block"
            >
              <img
                src="/images/products/air-conditioner.jpg"
                alt="Inverter AC in Living Room"
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-card-zoom"
              />
              <div className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-4 py-1.5 font-label text-label-sm text-on-surface">
                Living Room ACs
              </div>
            </Link>
            <Link
              href="/categories/home-appliances/washing-machines"
              className="relative rounded-xl overflow-hidden border border-outline-variant group block"
            >
              <img
                src="/images/products/washing-machine.jpg"
                alt="Front-Load Washer in Laundry"
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-card-zoom"
              />
              <div className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-4 py-1.5 font-label text-label-sm text-on-surface">
                AI Laundry &amp; Washers
              </div>
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
