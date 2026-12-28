"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function BusinessSolutionsSection() {
  return (
    <section
      id="business-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-12"
    >
      <ScrollReveal>
        <div className="rounded-xl bg-soft-lavender p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-8 border border-outline-variant">
          <div className="max-w-2xl">
            <span className="px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
              B2B &amp; INSTITUTIONAL
            </span>
            <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-soft-lavender mt-3">
              Big Requirements? We&apos;ve Got Bigger Solutions.
            </h2>
            <p className="font-body text-body-md sm:text-body-lg text-on-soft-lavender mt-2">
              Supplying retail shops, offices, schools, colleges, computer labs,
              gaming centres &amp; bulk electronics buyers with custom
              configurations and quotations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/business"
              className="px-6 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-md sm:text-label-lg hover:bg-primary/90 transition-colors"
            >
              Request a Quote
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md sm:text-label-lg hover:bg-deep-charcoal/90 transition-colors"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
