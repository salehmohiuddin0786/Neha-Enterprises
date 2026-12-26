"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { GAMING_COLLECTION } from "@/data/homeContent";

const GAMING_ROUTES = {
  "Pro Mechanical Peripherals": "/categories/accessories/keyboards",
  "RTX Series Graphics Cards": "/categories/pc-components/graphics-cards",
  "Prebuilt Gaming Towers": "/categories/computers/gaming-pcs",
  "Spatial Gaming Headsets": "/categories/tvs-and-audio/headphones",
};

export function GamingSection() {
  return (
    <section
      id="gaming-v3"
      className="bg-deep-charcoal text-on-deep-charcoal py-12 sm:py-16"
    >
      <ScrollReveal className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6 sm:mb-8">
          <div>
            <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-deep-charcoal">
              Play Beyond Limits.
            </h2>
            <p className="font-body text-body-md text-secondary mt-1">
              Gaming laptops, desktops, GPUs, monitors, keyboards, mice &amp; headsets.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {GAMING_COLLECTION.map((item) => (
            <Link
              key={item.title}
              href={GAMING_ROUTES[item.title] || "/categories/computers/gaming-pcs"}
              className="rounded-lg bg-dark-surface-container border border-dark-outline-variant p-4 sm:p-5 flex flex-col gap-3 hover:border-primary transition-colors group"
            >
              <div className="overflow-hidden rounded-DEFAULT">
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-card-zoom"
                />
              </div>
              <h3 className="font-headline text-headline-sm text-on-deep-charcoal">
                {item.title}
              </h3>
              <p className="font-mono text-mono-md text-tertiary tabular-nums">
                {item.priceLabel}
              </p>
            </Link>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
