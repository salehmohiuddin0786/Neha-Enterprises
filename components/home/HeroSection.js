"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, ArrowDown } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function HeroSection() {
  const sectionRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 sm:py-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-outline-variant">
        {/* Left Content Area: Warm Cream */}
        <div className="lg:col-span-6 bg-warm-cream p-5 sm:p-8 lg:p-12 flex flex-col justify-between gap-6 sm:gap-8">
          <div className="flex flex-col gap-4 sm:gap-6">
            <span className="hero-stagger inline-flex self-start items-center gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-surface border border-outline-variant font-label text-label-sm text-on-surface">
              THE NEXT GENERATION OF SHOPPING
            </span>
            <h1 className="hero-stagger font-display text-display-xl-mobile sm:text-display-lg lg:text-display-xl text-on-warm-cream text-balance">
              Everything Tech.{" "}
              <span className="inline-block bg-primary text-on-primary px-2 sm:px-3 py-0.5 rounded-sm sm:rounded-md">
                Anything Possible.
              </span>
            </h1>
            <p className="hero-stagger font-body text-body-md sm:text-body-lg text-on-warm-cream max-w-prose">
              Discover the latest electronics, smarter appliances and powerful
              computers — all in one destination.
            </p>
            <div className="hero-stagger flex flex-wrap items-center gap-2.5 sm:gap-4 pt-1 sm:pt-2">
              <a
                href="#categories-v3"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-3.5 rounded-full bg-primary text-on-primary font-label text-label-md sm:text-label-lg hover:bg-primary/90 transition-colors duration-state-change whitespace-nowrap"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-[18px] h-[18px] shrink-0" />
              </a>
              <Link
                href="/build-pc"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 sm:px-7 py-3 sm:py-3.5 rounded-full bg-surface border border-deep-charcoal text-on-surface font-label text-label-md sm:text-label-lg hover:bg-soft-lavender transition-colors duration-state-change whitespace-nowrap"
              >
                <span>Build Your PC</span>
              </Link>
            </div>
          </div>

          {/* Animated Downward Scroll Indicator */}
          <a
            href="#categories-v3"
            className="hero-stagger hidden sm:inline-flex items-center gap-2 self-start font-label text-label-md text-on-warm-cream hover:opacity-80 transition-opacity"
          >
            <span className="w-8 h-8 rounded-full border border-deep-charcoal flex items-center justify-center animate-bounce">
              <ArrowDown className="w-[18px] h-[18px]" />
            </span>
            <span>Scroll to explore playground</span>
          </a>
        </div>

        {/* Right Visual Area: Lavender Product Playground */}
        <div
          id="hero-playground"
          className="lg:col-span-6 bg-soft-lavender p-4 sm:p-6 lg:p-10 relative flex items-center justify-center overflow-hidden min-h-[220px] sm:min-h-[340px] lg:min-h-[520px]"
        >
          {/* Playful Geometric Shapes */}
          <div className="hidden sm:block absolute top-8 right-10 w-16 lg:w-20 h-16 lg:h-20 rounded-full bg-tertiary" />
          <div className="hidden sm:block absolute bottom-10 left-8 w-12 lg:w-16 h-12 lg:h-16 rounded-DEFAULT bg-primary" />

          <img
            src="/images/stitch/stitch-03-24cc3a9dca55.jpg"
            alt="3D composition of smartphone, laptop, headphones, controller, and smartwatch"
            className="relative z-10 w-full h-48 sm:h-72 lg:h-[460px] object-cover rounded-lg animate-float"
          />

          {/* Floating Labels */}
          <span className="hidden lg:inline-flex absolute top-8 left-8 z-20 px-4 py-2 rounded-full bg-surface border border-outline-variant font-label text-label-md text-on-surface animate-float-alt shadow-sm">
            Discover More
          </span>
          <span className="hidden lg:inline-flex absolute bottom-16 right-8 z-20 px-4 py-2 rounded-full bg-tertiary border border-deep-charcoal font-label text-label-md text-on-tertiary animate-float shadow-sm">
            Latest Technology
          </span>
          <span className="hidden lg:inline-flex absolute bottom-6 left-1/3 z-20 px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md shadow-sm">
            Built for You
          </span>
        </div>
      </div>

      {/* Subtle route cue on mobile/tablet */}
      <div className="mt-3 flex items-center justify-between lg:hidden px-1">
        <span className="font-label text-label-sm text-muted-text">
          Sample INR demo pricing shown
        </span>
        <Link href="/shop" className="font-label text-label-sm text-on-surface underline whitespace-nowrap shrink-0">
          Browse Full Catalogue →
        </Link>
      </div>
    </section>
  );
}
