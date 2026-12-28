"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function OffersSection() {
  return (
    <section id="offers-v3" className="bg-primary py-12 sm:py-16">
      <ScrollReveal className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-xl">
          <span className="px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
            SEASONAL &amp; BUNDLE OFFERS
          </span>
          <h2 className="font-display text-display-md-mobile sm:text-display-lg text-on-primary mt-3">
            Big Tech. Better Deals.
          </h2>
          <p className="font-body text-body-md sm:text-body-lg text-on-primary mt-2">
            Explore bundle savings, clearance drops, and seasonal promotions with
            transparent sample pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:w-auto w-full">
          <Link href="/categories/offers/featured-deals" className="rounded-lg bg-surface p-5 hover:-translate-y-0.5 transition-transform">
            <span className="px-2.5 py-0.5 rounded-full bg-fresh-lime text-on-fresh-lime font-label text-label-sm">
              BUNDLE DEAL
            </span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-2">
              Laptop + ANC Headset
            </h3>
            <p className="font-mono text-mono-md text-on-surface mt-1 tabular-nums">
              ₹1,59,990* Sample
            </p>
          </Link>
          <Link href="/categories/offers/clearance" className="rounded-lg bg-surface p-5 hover:-translate-y-0.5 transition-transform">
            <span className="px-2.5 py-0.5 rounded-full bg-soft-lavender text-on-soft-lavender font-label text-label-sm">
              CLEARANCE
            </span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-2">
              4K Smart TV 55&quot;
            </h3>
            <p className="font-mono text-mono-md text-on-surface mt-1 tabular-nums">
              ₹44,990* Sample
            </p>
          </Link>
        </div>
      </ScrollReveal>
    </section>
  );
}
