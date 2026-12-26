import { notFound } from "next/navigation";
import { CATEGORIES, getCategoryBySlug } from "@/data/categories";
import { CatalogueSuspenseWrapper } from "@/components/products/CatalogueSuspenseWrapper";

export function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({ params }) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Category — NEHA ENTERPRISES V3" };
  return {
    title: `${category.name} — NEHA ENTERPRISES V3`,
    description: category.description,
  };
}

export default async function CategoryPage({ params }) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  return <CatalogueSuspenseWrapper mode="category" category={category} />;
}
