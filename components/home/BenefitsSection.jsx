"use client";

import {
  BadgeCheck,
  Lock,
  Truck,
  Headphones,
  Shield,
  RefreshCw,
} from "lucide-react";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { BENEFITS } from "@/data/homeContent";

const ICON_MAP = {
  BadgeCheck,
  Lock,
  Truck,
  Headphones,
  Shield,
  RefreshCw,
};

export function BenefitsSection() {
  return (
    <section
      id="benefits-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-10"
    >
      <ScrollReveal>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {BENEFITS.map((item) => {
            const Icon = ICON_MAP[item.icon] || BadgeCheck;
            return (
              <div
                key={item.label}
                className="rounded-DEFAULT border border-outline-variant p-4 flex flex-col gap-2 hover:border-deep-charcoal transition-colors"
              >
                <Icon className="w-6 h-6 text-on-surface" />
                <h3 className="font-headline text-label-md sm:text-label-lg text-on-surface">
                  {item.label}
                </h3>
              </div>
            );
          })}
        </div>
      </ScrollReveal>
    </section>
  );
}
