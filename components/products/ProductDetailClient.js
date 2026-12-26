"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ZoomIn,
  Heart,
  ArrowLeftRight,
  Ruler,
  Minus,
  Plus,
  Share2,
  X,
} from "lucide-react";
import { ALL_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";
import { calculateDiscountPercent, formatINR } from "@/lib/format";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const TABS = [
  { id: "specs", label: "Specifications" },
  { id: "desc", label: "Description" },
  { id: "warranty", label: "Warranty & Installation" },
  { id: "delivery", label: "Delivery & Returns" },
];

export function ProductDetailClient({ product, relatedProducts }) {
  const router = useRouter();
  const {
    wishlistIds,
    toggleWishlist,
    addToCart,
    startBuyNowSession,
    setIsCartOpen,
    addToCompare,
    recentlyViewedSlugs,
    recordRecentlyViewed,
    showToast,
  } = useStore();
  const prefersReduced = useReducedMotion();

  const normalizedGallery = useMemo(() => {
    if (Array.isArray(product.gallery) && product.gallery.length > 0) {
      return product.gallery.map((g) =>
        typeof g === "string" ? { src: g, alt: product.title } : g
      );
    }
    return [{ src: product.image, alt: product.title }];
  }, [product]);

  const variants = product.variants?.length
    ? product.variants
    : [
        {
          label: "Standard",
          price: product.price,
          mrp: product.mrp || null,
          desc: product.specs,
        },
      ];

  const [activeImage, setActiveImage] = useState(normalizedGallery[0]);
  const [selectedVariant, setSelectedVariant] = useState(variants[0]);
  const [qty, setQty] = useState(1);
  const [pinCode, setPinCode] = useState("");
  const [pinStatus, setPinStatus] = useState(
    "Demo checker only — final delivery timelines and installation availability are confirmed at order time."
  );
  const [activeTab, setActiveTab] = useState("specs");
  const [zoomOpen, setZoomOpen] = useState(false);

  // Record this product as recently viewed
  useEffect(() => {
    recordRecentlyViewed(product.slug);
  }, [product.slug, recordRecentlyViewed]);

  // Escape & scroll-lock for Zoom Modal
  useEffect(() => {
    if (!zoomOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [zoomOpen]);

  const isSaved =
    wishlistIds.includes(product.id) || wishlistIds.includes(product.slug);

  const activeMrp = selectedVariant.mrp ?? product.mrp ?? null;
  const discountPct = calculateDiscountPercent(selectedVariant.price, activeMrp);

  const specs = product.specifications?.length
    ? product.specifications
    : [
        { label: "Brand", value: product.brand },
        { label: "Category", value: `${product.category}${product.subcategory ? ` · ${product.subcategory}` : ""}` },
        { label: "Highlights", value: product.specs },
        { label: "Model Reference", value: product.modelRef || "Placeholder SKU" },
      ];

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedSlugs
      .filter((s) => s !== product.slug)
      .map((s) => ALL_PRODUCTS.find((p) => p.slug === s))
      .filter(Boolean)
      .slice(0, 4);
  }, [recentlyViewedSlugs, product.slug]);

  const handleCheckPin = () => {
    const clean = pinCode.trim();
    if (/^\d{6}$/.test(clean)) {
      setPinStatus(
        `PIN ${clean} validated (demo mode only — no live logistics check performed).`
      );
    } else {
      setPinStatus("Please enter a valid 6-digit PIN code.");
    }
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, text: product.specs, url });
        return;
      }
      if (navigator.clipboard && url) {
        await navigator.clipboard.writeText(url);
        showToast("Product link copied to clipboard");
        return;
      }
    } catch {
      // User cancelled share or clipboard blocked
    }
    showToast("Share link ready in browser address bar");
  };

  const handleBuyNow = () => {
    const session = startBuyNowSession(product, selectedVariant, qty);
    if (!session) return;
    router.push("/checkout?mode=buy-now");
  };

  return (
    <>
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-10 sm:gap-12 pb-36 lg:pb-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 font-label text-label-sm text-muted-text flex-wrap"
        >
          <Link href="/" className="hover:text-on-surface">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-on-surface">
            Shop All
          </Link>
          <span>/</span>
          <Link
            href={`/categories/${product.categorySlug}`}
            className="hover:text-on-surface"
          >
            {product.category}
          </Link>
          {product.subcategorySlug && (
            <>
              <span>/</span>
              <Link
                href={`/categories/${product.categorySlug}/${product.subcategorySlug}`}
                className="hover:text-on-surface"
              >
                {product.subcategory}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-on-surface">{product.title}</span>
        </nav>

        {/* Main Product Showcase */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 flex flex-col gap-3 sm:gap-4">
            <div className="relative rounded-xl overflow-hidden bg-warm-cream border border-outline-variant p-3 sm:p-6">
              <img
                src={activeImage.src}
                alt={activeImage.alt || product.title}
                onClick={() => setZoomOpen(true)}
                className="w-full h-64 sm:h-80 lg:h-[460px] object-cover rounded-lg cursor-zoom-in"
              />
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-5 right-5 sm:bottom-9 sm:right-9 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-outline-variant font-label text-label-sm text-on-surface hover:border-deep-charcoal transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Zoom Image</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {normalizedGallery.slice(0, 3).map((item, idx) => (
                <button
                  key={`${item.src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(item)}
                  aria-label={`View image ${idx + 1}: ${item.alt}`}
                  className={`rounded-DEFAULT overflow-hidden p-1 bg-surface border-2 transition-colors ${
                    activeImage.src === item.src
                      ? "border-deep-charcoal"
                      : "border-outline-variant hover:border-deep-charcoal"
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    className="w-full h-16 sm:h-20 object-cover rounded-sm"
                  />
                </button>
              ))}
              <div className="rounded-DEFAULT border border-outline-variant bg-surface-container flex flex-col items-center justify-center p-2 text-center">
                <Ruler className="w-5 h-5 text-muted-text" />
                <span className="font-label text-label-sm text-muted-text mt-1">
                  Dimensions
                </span>
              </div>
            </div>
            {product.imageSource && (
              <p className="font-body text-body-sm text-muted-text">
                Visual note: {product.imageSource} (not a verified photo of actual inventory).
              </p>
            )}
          </div>

          {/* Purchase Column */}
          <div className="lg:col-span-6 flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-soft-lavender text-on-soft-lavender font-label text-label-sm uppercase">
                    {product.brand} · {product.subcategory || product.category}
                  </span>
                  {product.condition && (
                    <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface font-label text-label-sm">
                      Condition: {product.condition}
                    </span>
                  )}
                </div>
                <span className="font-mono text-mono-sm text-muted-text">
                  Model: {product.modelRef || "Placeholder"}
                </span>
              </div>
              <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface text-balance">
                {product.title}
              </h1>
              <p className="font-body text-body-md text-muted-text">{product.specs}</p>
            </div>

            <div className="rounded-lg bg-warm-cream border border-outline-variant p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-label text-label-sm text-on-warm-cream">
                  SAMPLE SELLING PRICE (DEMO)
                </p>
                <div className="flex items-baseline gap-2.5 flex-wrap mt-0.5">
                  <p className="font-mono text-headline-lg sm:text-display-md text-on-warm-cream tabular-nums">
                    {formatINR(selectedVariant.price)}
                  </p>
                  {activeMrp && (
                    <span className="font-mono text-headline-sm text-muted-text line-through tabular-nums">
                      {formatINR(activeMrp)}
                    </span>
                  )}
                  {discountPct && (
                    <span className="px-2.5 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-on-warm-cream mt-1">
                  {activeMrp
                    ? "Demo sample MRP comparison from Stitch V3 export."
                    : "Verified MRP shown only once confirmed in an official price sheet."}
                </p>
              </div>
              <span className="self-start sm:self-center px-3.5 py-1.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm shrink-0">
                {product.availabilityLabel || "Demo · Enquire Stock"}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <p className="font-label text-label-sm text-muted-text">
                SELECT VARIANT
              </p>
              <div className="flex items-center gap-2.5 flex-wrap">
                {variants.map((variant) => {
                  const active = selectedVariant.label === variant.label;
                  return (
                    <button
                      key={variant.label}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-4 py-2.5 rounded-full font-label text-label-md transition-colors ${
                        active
                          ? "bg-deep-charcoal text-on-deep-charcoal"
                          : "bg-surface border border-outline-variant text-on-surface hover:border-deep-charcoal"
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
              <p className="font-body text-body-sm text-muted-text">
                Selected: {selectedVariant.desc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-outline-variant bg-surface px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-label-lg tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-8 h-8 rounded-full hover:bg-surface-container-high flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  addToCart(
                    {
                      ...product,
                      name: `${product.title} (${selectedVariant.label})`,
                      price: selectedVariant.price,
                      priceLabel: formatINR(selectedVariant.price),
                    },
                    qty
                  )
                }
                className="flex-1 min-w-[140px] py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 transition-colors"
              >
                Add to Cart
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className="px-6 py-3.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-lg hover:bg-deep-charcoal/90 transition-colors"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product.title)}
                aria-label="Wishlist"
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors ${
                  isSaved
                    ? "bg-secondary text-on-secondary border-deep-charcoal"
                    : "border-outline-variant hover:bg-warm-cream"
                }`}
              >
                <Heart className={`w-5 h-5 ${isSaved ? "fill-current" : ""}`} />
              </button>

              <button
                type="button"
                onClick={() => addToCompare(product)}
                aria-label="Compare"
                className="w-12 h-12 rounded-full border border-outline-variant flex items-center justify-center hover:bg-soft-lavender transition-colors"
              >
                <ArrowLeftRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="w-12 h-12 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-lg bg-surface-container border border-outline-variant p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label
                  htmlFor="pin-input"
                  className="font-label text-label-sm text-muted-text"
                >
                  DELIVERY PIN CODE CHECKER
                </label>
                <span className="px-2 py-0.5 rounded-full bg-warm-cream font-label text-[11px] text-on-warm-cream">
                  Demo Mode
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 rounded-full bg-surface border border-outline-variant px-4 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0"
                />
                <button
                  type="button"
                  onClick={handleCheckPin}
                  className="px-5 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm shrink-0"
                >
                  Check
                </button>
              </div>
              <p className="font-body text-body-sm text-muted-text">{pinStatus}</p>
            </div>
          </div>
        </section>

        {/* Info Tabs */}
        <section className="rounded-xl border border-outline-variant bg-surface p-5 sm:p-8 flex flex-col gap-6">
          <div
            role="tablist"
            aria-label="Product information tabs"
            className="flex items-center gap-2 flex-wrap border-b border-outline-variant pb-4"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 sm:px-5 py-2 rounded-full font-label text-label-sm sm:text-label-md transition-colors ${
                  activeTab === tab.id
                    ? "bg-deep-charcoal text-on-deep-charcoal"
                    : "text-on-surface hover:bg-surface-container-high"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "specs" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-DEFAULT bg-surface-container p-4 flex justify-between gap-4"
                >
                  <span className="font-label text-label-sm text-muted-text">
                    {spec.label}
                  </span>
                  <span className="font-body text-body-md text-on-surface text-right">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "desc" && (
            <p className="font-body text-body-lg text-on-surface max-w-prose">
              {product.description ||
                "Sample catalogue preview from the Neha Enterprises V3 Digital Playground export. Verified product descriptions and datasheets will be synced during backend integration."}
            </p>
          )}

          {activeTab === "warranty" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="rounded-DEFAULT bg-warm-cream p-5">
                <h3 className="font-headline text-headline-sm text-on-warm-cream">
                  Warranty Information
                </h3>
                <p className="font-body text-body-md text-on-warm-cream mt-2">
                  {product.warrantyNote ||
                    "Warranty terms are not specified in the demo export. Official manufacturer warranty terms will be shown once verified product records are connected."}
                </p>
              </div>
              <div className="rounded-DEFAULT bg-soft-lavender p-5">
                <h3 className="font-headline text-headline-sm text-on-soft-lavender">
                  Installation Information
                </h3>
                <p className="font-body text-body-md text-on-soft-lavender mt-2">
                  Installation availability is confirmed per eligible appliance SKU once live fulfilment is enabled.
                </p>
              </div>
            </div>
          )}

          {activeTab === "delivery" && (
            <p className="font-body text-body-md text-on-surface max-w-prose">
              No guaranteed delivery promise is displayed during Phase 1B demo mode. Final delivery timelines, scheduled drop-off slots, and return policies will be synced during backend integration.
            </p>
          )}
        </section>

        {/* Related Products */}
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              Related Products
            </h2>
            <Link
              href="/shop"
              className="font-label text-label-md text-on-surface underline shrink-0"
            >
              View All Products →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {relatedProducts.map((item) => (
              <article
                key={item.id}
                className="rounded-lg bg-surface border border-outline-variant p-4 flex flex-col justify-between gap-3 hover:border-deep-charcoal transition-colors"
              >
                <div>
                  <Link href={`/products/${item.slug}`}>
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-40 object-cover rounded-DEFAULT mb-3"
                    />
                  </Link>
                  <span className="font-label text-label-sm text-muted-text uppercase">
                    {item.brand}
                  </span>
                  <Link
                    href={`/products/${item.slug}`}
                    className="block font-headline text-headline-sm text-on-surface mt-0.5 hover:underline"
                  >
                    {item.title}
                  </Link>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
                  <span className="font-mono text-headline-sm tabular-nums">
                    {formatINR(item.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    className="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Recently Viewed Products */}
        {recentlyViewedProducts.length > 0 && (
          <section className="flex flex-col gap-5 pt-4 border-t border-outline-variant">
            <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {recentlyViewedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="rounded-lg bg-surface border border-outline-variant p-4 flex items-center gap-3 hover:border-deep-charcoal transition-colors"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-16 h-16 rounded-sm object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-label text-label-sm text-muted-text uppercase truncate">
                      {item.brand}
                    </p>
                    <p className="font-headline text-label-lg text-on-surface truncate">
                      {item.title}
                    </p>
                    <p className="font-mono text-mono-sm text-on-surface tabular-nums">
                      {formatINR(item.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Mobile Purchase Bar (sits cleanly above MobileBottomNav) */}
      <div className="lg:hidden fixed bottom-[60px] inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-outline-variant px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-label text-[11px] text-muted-text truncate">
            {selectedVariant.label}
          </p>
          <p className="font-mono text-headline-sm text-on-surface tabular-nums leading-tight">
            {formatINR(selectedVariant.price)}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            addToCart(
              {
                ...product,
                name: `${product.title} (${selectedVariant.label})`,
                price: selectedVariant.price,
                priceLabel: formatINR(selectedVariant.price),
              },
              qty
            )
          }
          className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md shrink-0"
        >
          Add to Cart
        </button>
      </div>

      {/* Zoom Modal */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Zoomed product image"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            className="fixed inset-0 z-50 bg-deep-charcoal/85 flex items-center justify-center p-4 sm:p-8"
            onClick={() => setZoomOpen(false)}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom preview"
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-surface text-on-surface flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activeImage.src}
              alt={`${product.title} zoomed preview`}
              className="max-h-[85vh] max-w-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
