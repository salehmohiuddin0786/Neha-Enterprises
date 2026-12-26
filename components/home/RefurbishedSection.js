"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { REFURBISHED_CARDS, REFURBISHED_FILTERS } from "@/data/homeContent";

export function RefurbishedSection() {
  return (
    <section id="refurbished-v3" className="bg-warm-cream py-12 sm:py-16">
      <ScrollReveal className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 flex flex-col gap-5">
          <span className="inline-flex self-start px-3.5 py-1 rounded-full bg-fresh-lime text-on-fresh-lime font-label text-label-sm">
            REFURBISHED MARKETPLACE
          </span>
          <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
            Great Tech. Smarter Spending.
          </h2>
          <p className="font-body text-body-md sm:text-body-lg text-on-warm-cream">
            Explore refurbished laptops and computers for work, study and everyday
            performance.
          </p>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {REFURBISHED_FILTERS.map((filter) => (
              <span
                key={filter}
                className="px-3.5 py-1.5 rounded-full bg-surface border border-outline-variant font-label text-label-sm text-on-surface"
              >
                {filter}
              </span>
            ))}
          </div>

          <Link
            href="/categories/refurbished"
            className="self-start px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md sm:text-label-lg hover:bg-deep-charcoal/90 transition-colors"
          >
            Explore Refurbished →
          </Link>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {REFURBISHED_CARDS.map((card) => (
            <div
              key={card.title}
              className="rounded-lg bg-surface border border-outline-variant p-5 hover:border-deep-charcoal transition-colors"
            >
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${card.badgeClass}`}
              >
                {card.grade}
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface mt-2">
                {card.title}
              </h3>
              <p className="font-mono text-mono-md text-on-surface mt-1 tabular-nums">
                {card.priceLabel}
              </p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
