"use client";

import { useState } from "react";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !consent) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <ScrollReveal>
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-8">
          <div>
            <h2 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
              Stay Ahead of the Upgrade.
            </h2>
            <p className="font-body text-body-md sm:text-body-lg text-on-warm-cream mt-1">
              Discover new products, technology updates and exclusive offers.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 w-full lg:w-auto lg:min-w-[420px]"
          >
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Newsletter email"
                className="flex-1 rounded-full bg-surface border border-outline-variant px-5 py-3 text-body-md text-on-surface focus:border-deep-charcoal focus:ring-0"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 transition-colors shrink-0"
              >
                Subscribe
              </button>
            </div>
            <label className="flex items-center gap-2 font-body text-body-sm text-on-warm-cream cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="rounded text-primary focus:ring-primary"
              />
              <span>I consent to receive product updates from NEHA ENTERPRISES.</span>
            </label>
            {subscribed && (
              <p className="font-label text-label-sm text-on-warm-cream">
                Subscribed (demo preview)! Watch your inbox for upcoming drops.
              </p>
            )}
          </form>
        </div>
      </ScrollReveal>
    </section>
  );
}
