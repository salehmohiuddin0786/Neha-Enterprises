"use client";

import { useState } from "react";
import Link from "next/link";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { PC_BUILDER_MODES, PC_BUILDER_PARTS, PC_HOTSPOTS } from "@/data/homeContent";
import { useStore } from "@/hooks/useStore";

export function PcBuilderSection() {
  const [selectedMode, setSelectedMode] = useState(PC_BUILDER_MODES[0]);
  const [selectedPart, setSelectedPart] = useState(null);
  const { showToast } = useStore();

  return (
    <section
      id="pc-builder-v3"
      className="bg-deep-charcoal text-on-deep-charcoal py-12 sm:py-20"
    >
      <ScrollReveal className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
        {/* Left: Visual PC with Hotspots */}
        <div className="lg:col-span-6 relative">
          <div className="rounded-xl overflow-hidden border border-dark-outline-variant bg-dark-surface-container p-2.5 sm:p-3 relative">
            <img
              src="/images/stitch/stitch-01-874d5d72d38f.jpg"
              alt="Custom RGB Glass Panel Gaming PC"
              className="w-full h-60 sm:h-80 lg:h-[460px] object-cover rounded-lg"
            />
            {PC_HOTSPOTS.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => showToast(spot.message)}
                aria-label={spot.message}
                className={`absolute w-7 h-7 rounded-full flex items-center justify-center font-label text-label-sm shadow-lg hover:scale-110 transition-transform ${spot.className}`}
              >
                {spot.number}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Interactive Component Selector & 3 Entry Points */}
        <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6">
          <div className="flex items-center gap-2 flex-wrap">
            {PC_BUILDER_MODES.map((mode) => {
              const active = selectedMode.id === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setSelectedMode(mode)}
                  className={`px-4 py-1.5 rounded-full font-label text-label-sm transition-colors duration-state-change ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-dark-surface-container border border-dark-outline-variant text-on-deep-charcoal hover:border-secondary"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          <h2 className="font-display text-display-md-mobile sm:text-display-lg text-on-deep-charcoal">
            Don&apos;t Just Buy a PC. Build Your Own.
          </h2>
          <p className="font-body text-body-md sm:text-body-lg text-secondary">
            Choose your components. Define your performance. Create a machine
            that&apos;s truly yours.
          </p>

          {/* 8 Component Selector Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PC_BUILDER_PARTS.map((part) => {
              const active = selectedPart === part.label;
              return (
                <button
                  key={part.label}
                  type="button"
                  onClick={() => {
                    setSelectedPart(part.label);
                    showToast(`${part.label} selected: ${part.value}`);
                  }}
                  className={`p-3 rounded-DEFAULT bg-dark-surface-container border text-left transition-colors ${
                    active
                      ? "border-primary"
                      : "border-dark-outline-variant hover:border-primary"
                  }`}
                >
                  <span className="font-label text-label-sm text-secondary block">
                    {part.label}
                  </span>
                  <span className="font-body text-body-sm text-on-deep-charcoal">
                    {part.value}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Future PC Builder Preview Box */}
          <div className="rounded-DEFAULT bg-dark-surface-container border border-dark-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-headline text-headline-sm text-on-deep-charcoal">
                {selectedMode.previewTitle}
              </p>
              <p className="font-body text-body-sm text-secondary">
                Interactive preview UI · Compatibility check runs in full builder
              </p>
            </div>
            <div className="sm:text-right shrink-0">
              <p className="font-mono text-headline-md text-tertiary tabular-nums">
                {selectedMode.priceLabel}
              </p>
              <span className="font-label text-label-sm text-on-deep-charcoal">
                Est. Sample Total
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <Link
              href="/build-pc"
              className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-primary text-on-primary font-label text-label-md sm:text-label-lg hover:bg-primary/90 transition-colors"
            >
              Start Building
            </Link>
            <Link
              href="/categories/computers/gaming-pcs"
              className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full border border-dark-outline-variant text-on-deep-charcoal font-label text-label-md sm:text-label-lg hover:border-secondary transition-colors"
            >
              Explore Prebuilt PCs
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
