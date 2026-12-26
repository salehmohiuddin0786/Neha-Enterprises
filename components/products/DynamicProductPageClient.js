"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductDetailClient } from "@/components/products/ProductDetailClient";
import { readVersionedStorage } from "@/lib/storage";

/**
 * Resolves runtime-created or patched Admin ERP demo products on `/products/[slug]`
 * without requiring a source-code edit or rebuild.
 */
export function DynamicProductPageClient({ slug, serverProduct, relatedProducts }) {
  const [resolved, setResolved] = useState(serverProduct);
  const [archived, setArchived] = useState(false);

  useEffect(() => {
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
  }, [slug, serverProduct]);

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
