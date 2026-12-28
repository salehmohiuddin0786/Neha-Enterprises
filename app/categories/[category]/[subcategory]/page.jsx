import { notFound } from "next/navigation";
import {
  CATEGORIES,
  getCategoryBySlug,
  getSubcategoryBySlug,
} from "@/data/categories";
import { CatalogueSuspenseWrapper } from "@/components/products/CatalogueSuspenseWrapper";

export function generateStaticParams() {
  const paths = [];
  for (const cat of CATEGORIES) {
    for (const sub of cat.subcategories) {
      paths.push({ category: cat.slug, subcategory: sub.slug });
    }
  }
  return paths;
}

export async function generateMetadata({ params }) {
  const { category: catSlug, subcategory: subSlug } = await params;
  const category = getCategoryBySlug(catSlug);
  const subcategory = getSubcategoryBySlug(catSlug, subSlug);
  if (!category || !subcategory) {
    return { title: "Category — NEHA ENTERPRISES V3" };
  }
  return {
    title: `${subcategory.name} · ${category.name} — NEHA ENTERPRISES V3`,
    description: `Browse ${subcategory.name} under ${category.name} — Neha Enterprises V3 demo catalogue.`,
  };
}

export default async function SubcategoryPage({ params }) {
  const { category: catSlug, subcategory: subSlug } = await params;
  const category = getCategoryBySlug(catSlug);
  const subcategory = getSubcategoryBySlug(catSlug, subSlug);
  if (!category || !subcategory) notFound();

  return (
    <CatalogueSuspenseWrapper
      mode="subcategory"
      category={category}
      subcategory={subcategory}
    />
  );
}
