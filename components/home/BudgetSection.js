"use client";

import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { BUDGET_TIERS } from "@/data/homeContent";

export function BudgetSection() {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <ScrollReveal>
        <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mb-5 sm:mb-6">
          Shop by Budget
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {BUDGET_TIERS.map((tier) => (
            <Link
              key={tier.range}
              href={
                tier.range === "Under ₹10,000"
                  ? "/shop?maxPrice=10000"
                  : tier.range === "₹10,000–₹25,000"
                  ? "/shop?maxPrice=25000"
                  : tier.range === "₹25,000–₹50,000"
                  ? "/shop?maxPrice=50000"
                  : tier.range === "₹50,000–₹1,00,000"
                  ? "/shop?maxPrice=100000"
                  : "/categories/computers"
              }
              className={`rounded-lg ${tier.bgClass} p-5 sm:p-6 hover:-translate-y-1 transition-transform duration-state-change`}
            >
              <p className="font-display text-headline-md">{tier.range}</p>
              <span className={`font-body text-body-sm ${tier.subClass}`}>
                {tier.subtitle}
              </span>
            </Link>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
