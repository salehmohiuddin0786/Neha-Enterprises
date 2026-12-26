/**
 * Centralised content for Neha Enterprises support & information routes.
 *
 * STRICT RULE: No official contact details, return windows, warranty commitments,
 * or shipping guarantees are fabricated. Every unapproved policy is explicitly
 * marked as draft content requiring owner approval.
 */

export const INFO_PAGES = {
  about: {
    slug: "about",
    badge: "ABOUT US · DRAFT",
    title: "About Neha Enterprises",
    subtitle: "Everything Tech. Anything Possible.",
    isDraft: true,
    accentBg: "bg-warm-cream",
    sections: [
      {
        heading: "Our Vision",
        body: "Neha Enterprises is designed as a modern, approachable electronics destination spanning mobiles, laptops, desktops, custom PCs, home appliances, TVs & audio, and institutional solutions.",
      },
      {
        heading: "Draft Notice",
        body: "Official company history, registration numbers, store locations and leadership details have not yet been supplied. Replace this draft text with owner-approved brand copy before public launch.",
      },
    ],
    links: [
      { label: "Explore All Products", href: "/shop" },
      { label: "Custom PC Builder", href: "/build-pc" },
      { label: "Business Enquiries", href: "/business" },
    ],
  },
  contact: {
    slug: "contact",
    badge: "CONTACT · PLACEHOLDER",
    title: "Contact Neha Enterprises",
    subtitle: "Official contact channels will be published after owner approval.",
    isDraft: true,
    accentBg: "bg-soft-lavender",
    sections: [
      {
        heading: "Store & Support Channels (Placeholders)",
        body: "Do not rely on placeholder contact details during frontend preview. Official address, phone number, email address, WhatsApp support line and business hours must be supplied and approved by the business owner.",
      },
      {
        heading: "For Bulk / Institutional Queries",
        body: "You can preview the bulk purchase enquiry layout and local validation at /business (backend submission is not connected yet).",
      },
    ],
    links: [
      { label: "Business Enquiry Preview", href: "/business" },
      { label: "Customer Support", href: "/support" },
      { label: "Frequently Asked Questions", href: "/faq" },
    ],
  },
  support: {
    slug: "support",
    badge: "CUSTOMER SUPPORT · DRAFT",
    title: "Customer Support Hub",
    subtitle: "Helpful links to policies, product discovery and draft assistance resources.",
    isDraft: true,
    accentBg: "bg-soft-blue",
    sections: [
      {
        heading: "Self-Service Resources (Frontend Preview)",
        body: "Use the links below to browse draft policies, explore the product catalogue, build a custom PC configuration or preview your shopping cart and wishlist.",
      },
      {
        heading: "Live Ticketing & Order Tracking",
        body: "Automated order tracking, ticket submission, and live chat require backend integration and are intentionally deferred from Phase 1C.",
      },
    ],
    links: [
      { label: "FAQ (Draft)", href: "/faq" },
      { label: "Shipping Policy (Draft)", href: "/shipping-policy" },
      { label: "Return Policy (Draft)", href: "/return-policy" },
      { label: "Warranty Information (Draft)", href: "/warranty" },
    ],
  },
  faq: {
    slug: "faq",
    badge: "FAQ · DRAFT CONTENT",
    title: "Frequently Asked Questions",
    subtitle: "General guidance about this Phase 1C frontend preview.",
    isDraft: true,
    accentBg: "bg-warm-cream",
    faqs: [
      {
        q: "Are the prices shown on this website final?",
        a: "No. Prices marked with an asterisk (*) are demonstration sample figures from the approved V3 Stitch design preview. Live pricing will be synced when the real catalogue and backend are connected.",
      },
      {
        q: "Can I place an actual order or make a payment?",
        a: "No. Checkout, cart coupons, PIN code checks and payment methods are frontend previews only. No live payments or orders are processed.",
      },
      {
        q: "How does the Custom PC Builder compatibility check work?",
        a: "It runs a pure JavaScript 16-rule engine validating sockets, DDR generations, RAM slots, form factor, GPU clearance, PSU capacity/connectors, cooler compatibility, storage interfaces and integrated graphics. Missing specifications are marked 'Information unavailable' rather than assumed compatible.",
      },
      {
        q: "What are the return and warranty periods?",
        a: "Official return windows, refund timelines and warranty coverage terms are draft placeholders requiring owner approval before publication.",
      },
    ],
    links: [
      { label: "Customer Support", href: "/support" },
      { label: "Contact (Placeholders)", href: "/contact" },
    ],
  },
  "shipping-policy": {
    slug: "shipping-policy",
    badge: "POLICY DRAFT",
    title: "Shipping Policy (Draft)",
    subtitle: "Draft template — requires owner approval prior to production launch.",
    isDraft: true,
    accentBg: "bg-soft-blue",
    sections: [
      {
        heading: "Serviceable Areas & Delivery Timelines",
        body: "Draft placeholder: Exact serviceable PIN codes, dispatch windows, courier partners and standard/express delivery timelines have not yet been finalised or approved.",
      },
      {
        heading: "Delivery Charges",
        body: "No shipping fee or free-delivery threshold is promised during Phase 1C. Actual charges will be configured once backend logistics integration is approved.",
      },
    ],
    links: [
      { label: "Return Policy (Draft)", href: "/return-policy" },
      { label: "Terms of Service (Draft)", href: "/terms" },
    ],
  },
  "return-policy": {
    slug: "return-policy",
    badge: "POLICY DRAFT",
    title: "Return & Refund Policy (Draft)",
    subtitle: "Draft template — requires owner approval prior to production launch.",
    isDraft: true,
    accentBg: "bg-warm-cream",
    sections: [
      {
        heading: "Eligibility & Return Window",
        body: "Draft placeholder: Official return windows, open-box conditions, non-returnable categories and DOA replacement procedures must be supplied and approved by Neha Enterprises management.",
      },
      {
        heading: "Refund Method & Processing Time",
        body: "No refund timeline or restocking fee rule is active or guaranteed in this frontend preview.",
      },
    ],
    links: [
      { label: "Warranty Information (Draft)", href: "/warranty" },
      { label: "Customer Support", href: "/support" },
    ],
  },
  warranty: {
    slug: "warranty",
    badge: "POLICY DRAFT",
    title: "Warranty Information (Draft)",
    subtitle: "Draft template — requires owner approval prior to production launch.",
    isDraft: true,
    accentBg: "bg-fresh-lime",
    sections: [
      {
        heading: "Manufacturer vs Store Warranty",
        body: "Draft placeholder: Specific warranty durations and claim procedures vary by brand and product category. No product warranty duration is fabricated on demo listings.",
      },
      {
        heading: "Refurbished & Custom PC Builds",
        body: "Owner-approved warranty terms for refurbished hardware and custom-assembled PCs will be published here once confirmed.",
      },
    ],
    links: [
      { label: "Return Policy (Draft)", href: "/return-policy" },
      { label: "Custom PC Builder", href: "/build-pc" },
    ],
  },
  "privacy-policy": {
    slug: "privacy-policy",
    badge: "POLICY DRAFT",
    title: "Privacy Policy (Draft)",
    subtitle: "Draft legal template — requires legal/owner review before launch.",
    isDraft: true,
    accentBg: "bg-soft-lavender",
    sections: [
      {
        heading: "Local Browser Storage (Phase 1C Preview)",
        body: "This frontend prototype stores cart, wishlist, comparison items, recent searches, recently viewed products and saved PC builds strictly in your browser's localStorage. No personal information is transmitted to external servers.",
      },
      {
        heading: "Production Data Practices",
        body: "Formal data retention, cookie consent, analytics and statutory privacy disclosures must be drafted and approved prior to backend integration and public launch.",
      },
    ],
    links: [
      { label: "Terms of Service (Draft)", href: "/terms" },
      { label: "Contact (Placeholders)", href: "/contact" },
    ],
  },
  terms: {
    slug: "terms",
    badge: "POLICY DRAFT",
    title: "Terms of Service (Draft)",
    subtitle: "Draft legal template — requires legal/owner review before launch.",
    isDraft: true,
    accentBg: "bg-warm-cream",
    sections: [
      {
        heading: "Demonstration Storefront Notice",
        body: "All product entries, sample prices (*), availability tags and policy drafts shown during Phase 1C are for UI/UX demonstration and do not constitute binding commercial offers.",
      },
      {
        heading: "Final Commercial Terms",
        body: "Governing law, pricing accuracy clauses, cancellation rights and dispute resolution terms require owner and legal counsel approval before production deployment.",
      },
    ],
    links: [
      { label: "Privacy Policy (Draft)", href: "/privacy-policy" },
      { label: "Shipping Policy (Draft)", href: "/shipping-policy" },
    ],
  },
};
