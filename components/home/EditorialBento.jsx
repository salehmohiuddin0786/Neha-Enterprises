"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function EditorialBento() {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <ScrollReveal>
        <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mb-5 sm:mb-8">
          Big Upgrades. Bigger Possibilities.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          {/* Large Lavender Card: Smartphones */}
          <div className="md:col-span-5 md:row-span-2 rounded-xl bg-soft-lavender p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <h3 className="font-display text-display-md-mobile lg:text-display-md text-on-soft-lavender">
                Your World. In Your Hands.
              </h3>
              <Link
                href="/categories/mobiles"
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md hover:bg-deep-charcoal/90 transition-colors"
              >
                Explore Mobiles →
              </Link>
            </div>
            <img
              src="/images/stitch/stitch-02-dfaa9f5d85d0.jpg"
              alt="Flagship Smartphones"
              className="w-full h-56 sm:h-72 object-cover rounded-lg"
            />
          </div>

          {/* Wide Lime Card: Laptops */}
          <div className="md:col-span-7 rounded-xl bg-fresh-lime p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6">
            <div>
              <h3 className="font-display text-headline-lg text-on-fresh-lime">
                Make More Possible.
              </h3>
              <p className="font-body text-body-md text-on-fresh-lime mt-1">
                Ultrabooks, creator laptops &amp; workstations.
              </p>
              <Link
                href="/categories/laptops"
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md hover:bg-deep-charcoal/90 transition-colors"
              >
                Explore Laptops →
              </Link>
            </div>
            <img
              src="/images/products/laptop.jpg"
              alt="Sleek Open Laptop"
              className="w-full sm:w-48 lg:w-56 h-40 object-cover rounded-DEFAULT shrink-0"
            />
          </div>

          {/* Tall Cream Card: Refrigerators */}
          <div className="md:col-span-3 rounded-xl bg-warm-cream p-6 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-headline text-headline-md text-on-warm-cream">
                Freshness Meets Innovation.
              </h3>
              <Link
                href="/categories/home-appliances/refrigerators"
                className="inline-block mt-3 font-label text-label-md text-on-warm-cream underline"
              >
                Shop Refrigerators →
              </Link>
            </div>
            <img
              src="/images/stitch/stitch-04-d3e3d928c6ba.jpg"
              alt="Modern Refrigerator"
              className="w-full h-40 object-cover rounded-DEFAULT"
            />
          </div>

          {/* Small Orange Card: Audio + Small Soft Blue Card: AC */}
          <div className="md:col-span-4 flex flex-col gap-4 sm:gap-5">
            <div className="flex-1 rounded-xl bg-primary p-5 sm:p-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-headline-md text-on-primary">
                  Feel Every Beat.
                </h3>
                <Link
                  href="/categories/tvs-and-audio/headphones"
                  className="inline-block mt-2 font-label text-label-md text-on-primary underline"
                >
                  Shop Audio →
                </Link>
              </div>
              <img
                src="/images/products/headphones.jpg"
                alt="Premium Headphones"
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-DEFAULT shrink-0"
              />
            </div>

            <div className="flex-1 rounded-xl bg-soft-blue p-5 sm:p-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-headline text-headline-md text-on-soft-blue">
                  Stay Cool. Live Better.
                </h3>
                <Link
                  href="/categories/home-appliances/air-conditioners"
                  className="inline-block mt-2 font-label text-label-md text-on-soft-blue underline"
                >
                  Shop ACs →
                </Link>
              </div>
              <img
                src="/images/products/air-conditioner.jpg"
                alt="Inverter Air Conditioner"
                className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-DEFAULT shrink-0"
              />
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
