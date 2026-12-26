import { DynamicProductPageClient } from "@/components/products/DynamicProductPageClient";
import { ALL_PRODUCTS } from "@/data/products";
import { getProductBySlug, getRelatedProducts } from "@/services/catalogueService";

export const dynamicParams = true;

export function generateStaticParams() {
  return ALL_PRODUCTS.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const exact = ALL_PRODUCTS.find((p) => p.slug === slug);
  if (!exact) {
    return {
      title: `Product Preview | NEHA ENTERPRISES V3`,
      description: `Dynamic demo product route preview.`,
    };
  }
  return {
    title: `${exact.title} — Product Details | NEHA ENTERPRISES V3`,
    description: `${exact.brand} ${exact.title} — ${exact.specs} (Sample demo data)`,
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const exact = ALL_PRODUCTS.find((p) => p.slug === slug) || null;
  const relatedProducts = await getRelatedProducts(exact || ALL_PRODUCTS[0], 4);

  return (
    <DynamicProductPageClient
      slug={slug}
      serverProduct={exact}
      relatedProducts={relatedProducts}
    />
  );
}
