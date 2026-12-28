"use client";

import { useState } from "react";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { ProductCard } from "@/components/products/ProductCard";
import { TRENDING_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";

const TABS = ["Trending", "New Arrivals", "Best Sellers", "Top Deals"];

export function TrendingProducts() {
  const [activeTab, setActiveTab] = useState("Trending");
  const { showToast } = useStore();

  const displayedProducts =
    activeTab === "Trending"
      ? TRENDING_PRODUCTS
      : [
          ...TRENDING_PRODUCTS.filter((p) => p.tab === activeTab),
          ...TRENDING_PRODUCTS.filter((p) => p.tab !== activeTab),
        ];

  return (
    <section
      id="trending-v3"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 sm:py-16"
    >
      <ScrollReveal>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 sm:mb-8">
          <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-surface">
            Everyone&apos;s Talking About These.
          </h2>
          <div className="flex items-center overflow-x-auto no-scrollbar rounded-full bg-surface-container-high p-1 border border-outline-variant self-start lg:self-auto max-w-full">
            {TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    showToast(`Showing ${tab}`);
                  }}
                  className={`shrink-0 px-3.5 sm:px-5 py-2 rounded-full font-label text-label-sm sm:text-label-md transition-colors duration-state-change ${
                    isActive
                      ? "bg-deep-charcoal text-on-deep-charcoal"
                      : "text-on-surface hover:bg-surface"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} variant="home" />
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
