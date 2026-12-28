"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";
import { readVersionedStorage } from "@/lib/storage";
import { isBackendCatalogueEnabled, publicCatalogueApi } from "@/services/backendCatalogueService";
import { API_BASE_URL } from "@/lib/apiClient";

/**
 * Resolves runtime-created or patched Admin ERP demo products on `/products/[slug]`
 * without requiring a rebuild. In backend mode (`NEXT_PUBLIC_AUTH_MODE=backend`),
 * fetches authoritatively from MySQL via `GET /api/v1/products/:slug` (no silent demo fallback).
 */
export function DynamicProductPageClient({ slug, serverProduct, relatedProducts }) {
  const router = useRouter();
  const backendMode = isBackendCatalogueEnabled();
  const [resolved, setResolved] = useState(backendMode ? null : serverProduct);
  const [archived, setArchived] = useState(false);
  const [loading, setLoading] = useState(backendMode);
  const [backendError, setBackendError] = useState(null);

  useEffect(() => {
    if (backendMode) {
      let active = true;
      setLoading(true);
      setBackendError(null);
      publicCatalogueApi
        .getProductBySlug(slug)
        .then((res) => {
          if (!active) return;
          if (res?.data?.redirectToSlug) {
            router.replace(`/products/${res.data.redirectToSlug}`);
            return;
          }
          const bp = res?.data?.product;
          if (bp) {
            const origin = API_BASE_URL.replace(/\/api\/v1$/, "");
            setResolved({
              id: bp.id,
              slug: bp.slug,
              sku: bp.sku,
              modelRef: bp.modelNumber || bp.sku,
              title: bp.title,
              brand: bp.brand?.name || "Unbranded",
              category: bp.category?.name || "Catalogue",
              categorySlug: bp.category?.slug || "shop",
              subcategory: bp.subcategory?.name || null,
              subcategorySlug: bp.subcategory?.slug || null,
              condition: bp.conditionType,
              price: bp.price ? bp.price.sellingPricePaise / 100 : null,
              mrp: bp.price?.mrpPaise != null ? bp.price.mrpPaise / 100 : null,
              specs: bp.shortDesc || "",
              image: bp.images?.[0] ? `${origin}${bp.images[0].url}` : "/images/products/image-unavailable.svg",
              imageSource: bp.images?.[0] ? "Uploaded catalogue asset" : "Honest placeholder (photo pending)",
              gallery: bp.images?.length
                ? bp.images.map((im) => ({ src: `${origin}${im.url}`, alt: im.altText }))
                : [{ src: "/images/products/image-unavailable.svg", alt: bp.title }],
              specifications: (bp.specifications || []).map((s) => ({ label: s.key, value: s.value })),
              isSample: false,
            });
          } else {
            setResolved(null);
          }
        })
        .catch((err) => {
          if (!active) return;
          if (err?.status === 404 && String(err?.message || "").toLowerCase().includes("archived")) {
            setArchived(true);
          } else if (err?.status === 404) {
            setResolved(null);
          } else {
            setBackendError(err?.message || "Backend unavailable.");
          }
        })
        .finally(() => { if (active) setLoading(false); });
      return () => { active = false; };
    }

    const overrides = readVersionedStorage("neha_v3_admin_product_overrides", { fallback: null });
    if (!overrides || typeof overrides !== "object") return;

    // 1. Check newly created admin demo product matching slug
    const createdHit = (overrides.created || []).find((p) => p.slug === slug);
    if (createdHit) {
      const patched = overrides.patches?.[createdHit.id]
        ? { ...createdHit, ...overrides.patches[createdHit.id] }
        : createdHit;
      if (patched.status === "Archived") {
        setArchived(true);
      } else {
        setResolved(patched);
      }
      return;
    }

    // 2. Check patches on seed product (price update or archival)
    if (serverProduct && overrides.patches?.[serverProduct.id]) {
      const patched = { ...serverProduct, ...overrides.patches[serverProduct.id] };
      if (patched.status === "Archived") {
        setArchived(true);
      } else {
        setResolved(patched);
      }
    }
  }, [slug, serverProduct, backendMode, router]);

  if (loading) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-xl bg-surface-container border border-outline-variant p-10 animate-pulse">
          <p className="font-label text-label-md text-muted-text">Loading live product details…</p>
        </div>
      </main>
    );
  }

  if (backendError) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-xl bg-warm-cream border border-error/40 p-10">
          <h1 className="font-display text-headline-lg text-on-warm-cream">Catalogue Unavailable</h1>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">{backendError}</p>
        </div>
      </main>
    );
  }

  if (archived) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10">
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
            Product Archived
          </h1>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">
            This demonstration product has been archived in the Admin ERP portal and is hidden from public listings.
          </p>
          <Link href="/shop" className="inline-block mt-6 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
            Browse Active Catalogue
          </Link>
        </div>
      </main>
    );
  }

  if (!resolved) {
    return (
      <main className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-10">
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-warm-cream">
            Product Not Found
          </h1>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-2">
            No active demo product matches <span className="font-mono">{slug}</span>.
          </p>
          <Link href="/shop" className="inline-block mt-6 px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md">
            Browse Catalogue
          </Link>
        </div>
      </main>
    );
  }

  return <ProductDetailClient product={resolved} relatedProducts={relatedProducts} />;
}
