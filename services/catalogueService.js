import { ALL_PRODUCTS, TRENDING_PRODUCTS, DEFAULT_PDP_SLUG } from "@/data/products";
import { CATEGORIES, getCategoryBySlug, getSubcategoryBySlug } from "@/data/categories";

/**
 * Centralised async catalogue service layer.
 *
 * Phase 1B runs strictly on the local Stitch V3 demo dataset (`data/products.js`).
 * Swap the body of each exported function with API / Server Action queries when
 * connecting the future MySQL backend — UI components require no redesign.
 */

export async function getCategories() {
  return CATEGORIES;
}

export async function getCategoryInfo(categorySlug) {
  return getCategoryBySlug(categorySlug);
}

export async function getSubcategoryInfo(categorySlug, subcategorySlug) {
  return getSubcategoryBySlug(categorySlug, subcategorySlug);
}

export function filterAndSortProducts({
  products = ALL_PRODUCTS,
  categorySlug = null,
  subcategorySlug = null,
  brands = [],
  conditions = [],
  specFilters = {},
  minPrice = 0,
  maxPrice = 250000,
  search = "",
  sort = "relevance",
} = {}) {
  const q = String(search || "").trim().toLowerCase();

  let list = products.filter((p) => {
    if (categorySlug === "offers") {
      if (!p.isOffer) return false;
      if (subcategorySlug && !(p.offerTags || []).includes(subcategorySlug)) return false;
    } else if (categorySlug === "refurbished") {
      if (p.categorySlug !== "refurbished") return false;
      if (subcategorySlug && p.subcategorySlug !== subcategorySlug) return false;
    } else if (categorySlug && categorySlug !== "all") {
      if (p.categorySlug !== categorySlug) return false;
      if (subcategorySlug && p.subcategorySlug !== subcategorySlug) return false;
    }

    if (p.price < minPrice || p.price > maxPrice) return false;
    if (brands.length > 0 && !brands.includes(p.brand)) return false;
    if (conditions.length > 0 && !conditions.includes(p.condition)) return false;

    for (const [specKey, specValues] of Object.entries(specFilters)) {
      if (!specValues || specValues.length === 0) continue;
      const val = p.specAttributes?.[specKey];
      if (!val || !specValues.includes(val)) return false;
    }

    if (q) {
      const specText = (p.specifications || [])
        .map((s) => `${s.label} ${s.value}`)
        .join(" ");
      const haystack = `${p.title} ${p.brand} ${p.category} ${p.subcategory} ${p.specs} ${p.modelRef || ""} ${specText}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  if (sort === "price-asc") {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (sort === "price-desc") {
    list = [...list].sort((a, b) => b.price - a.price);
  } else if (sort === "newest") {
    list = [...list].sort(
      (a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) || a.sortOrder - b.sortOrder
    );
  } else {
    list = [...list].sort(
      (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) || a.sortOrder - b.sortOrder
    );
  }

  return list;
}

export function getProductCountsByCategory() {
  const counts = { all: ALL_PRODUCTS.length, offers: 0 };
  for (const cat of CATEGORIES) {
    if (cat.slug === "offers") continue;
    counts[cat.slug] = 0;
  }
  for (const p of ALL_PRODUCTS) {
    if (counts[p.categorySlug] !== undefined) counts[p.categorySlug] += 1;
    if (p.isOffer) counts.offers += 1;
  }
  return counts;
}

export function getFacetsForProducts(products) {
  const brandSet = new Set();
  const conditionSet = new Set();
  const specMap = {};
  let minP = Infinity;
  let maxP = 0;

  for (const p of products) {
    brandSet.add(p.brand);
    if (p.condition) conditionSet.add(p.condition);
    if (p.price < minP) minP = p.price;
    if (p.price > maxP) maxP = p.price;
    if (p.specAttributes) {
      for (const [k, v] of Object.entries(p.specAttributes)) {
        if (!specMap[k]) specMap[k] = new Set();
        specMap[k].add(v);
      }
    }
  }

  const specs = Object.fromEntries(
    Object.entries(specMap).map(([k, s]) => [k, Array.from(s).sort()])
  );

  return {
    brands: Array.from(brandSet).sort(),
    conditions: Array.from(conditionSet).sort(),
    specs,
    minPrice: Number.isFinite(minP) ? minP : 0,
    maxPrice: maxP > 0 ? maxP : 200000,
  };
}

export async function getTrendingProducts() {
  return TRENDING_PRODUCTS;
}

export async function getCatalogueProducts(params = {}) {
  return filterAndSortProducts({ products: ALL_PRODUCTS, ...params });
}

export async function getProductBySlug(slug) {
  return (
    ALL_PRODUCTS.find((p) => p.slug === slug) ||
    ALL_PRODUCTS.find((p) => p.slug === DEFAULT_PDP_SLUG) ||
    ALL_PRODUCTS[0]
  );
}

export async function getRelatedProducts(product, limit = 4) {
  if (!product) return ALL_PRODUCTS.slice(0, limit);
  if (product.relatedSlugs?.length) {
    const resolved = product.relatedSlugs
      .map((s) => ALL_PRODUCTS.find((p) => p.slug === s))
      .filter(Boolean);
    if (resolved.length >= limit) return resolved.slice(0, limit);
    const rest = ALL_PRODUCTS.filter(
      (p) => p.slug !== product.slug && !resolved.some((r) => r.slug === p.slug)
    );
    return [...resolved, ...rest].slice(0, limit);
  }
  return ALL_PRODUCTS.filter((p) => p.slug !== product.slug).slice(0, limit);
}

export async function searchAllProducts(query) {
  return filterAndSortProducts({ products: ALL_PRODUCTS, search: query, sort: "relevance" });
}

export function getSearchSuggestions(query, limit = 6) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) {
    return {
      products: ALL_PRODUCTS.slice(0, 4),
      categories: CATEGORIES.slice(0, 4),
    };
  }
  const products = filterAndSortProducts({
    products: ALL_PRODUCTS,
    search: q,
    sort: "relevance",
  }).slice(0, limit);

  const matchingCategories = [];
  for (const cat of CATEGORIES) {
    if (cat.name.toLowerCase().includes(q)) {
      matchingCategories.push({ label: cat.name, href: `/categories/${cat.slug}` });
    }
    for (const sub of cat.subcategories) {
      if (sub.name.toLowerCase().includes(q)) {
        matchingCategories.push({
          label: `${sub.name} (${cat.name})`,
          href: `/categories/${cat.slug}/${sub.slug}`,
        });
      }
    }
  }
  return {
    products,
    categories: matchingCategories.slice(0, 4),
  };
}
