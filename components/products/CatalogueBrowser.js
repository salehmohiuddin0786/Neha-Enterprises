"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, SlidersHorizontal, X, PackageOpen, SearchX } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORIES } from "@/data/categories";
import { ALL_PRODUCTS } from "@/data/products";
import {
  filterAndSortProducts,
  getFacetsForProducts,
  getProductCountsByCategory,
} from "@/services/catalogueService";
import { ProductCard } from "@/components/products/ProductCard";
import { useStore } from "@/hooks/useStore";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatINR } from "@/lib/format";

const PAGE_SIZE = 8;

function parseListParam(val) {
  return val ? val.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

export function CatalogueBrowser({
  mode = "shop",
  category = null,
  subcategory = null,
  initialQuery = "",
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showToast, recentlyViewedSlugs } = useStore();
  const prefersReduced = useReducedMotion();

  const categorySlug = category ? category.slug : "all";
  const subcategorySlug = subcategory ? subcategory.slug : null;

  // Read initial filter state from URL query params
  const urlBrands = useMemo(() => parseListParam(searchParams.get("brand")), [searchParams]);
  const urlConditions = useMemo(() => parseListParam(searchParams.get("condition")), [searchParams]);
  const urlSort = searchParams.get("sort") || "relevance";
  const urlView = searchParams.get("view") === "list" ? "list" : "grid";
  const urlMaxPrice = Number(searchParams.get("maxPrice")) || 200000;
  const urlQ = searchParams.get("q") ?? initialQuery;

  const [searchInput, setSearchInput] = useState(urlQ);
  const [selectedBrands, setSelectedBrands] = useState(urlBrands);
  const [selectedConditions, setSelectedConditions] = useState(urlConditions);
  const [specFilters, setSpecFilters] = useState({});
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const [sortMode, setSortMode] = useState(urlSort);
  const [viewMode, setViewMode] = useState(urlView);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Sync state back when browser back/forward changes URL query params
  useEffect(() => {
    setSelectedBrands(urlBrands);
    setSelectedConditions(urlConditions);
    setSortMode(urlSort);
    setViewMode(urlView);
    setMaxPrice(urlMaxPrice);
    setSearchInput(urlQ);
  }, [urlBrands, urlConditions, urlSort, urlView, urlMaxPrice, urlQ]);

  const updateUrlParams = (overrides = {}) => {
    const next = {
      q: overrides.q !== undefined ? overrides.q : searchInput,
      brand: overrides.brand !== undefined ? overrides.brand : selectedBrands,
      condition: overrides.condition !== undefined ? overrides.condition : selectedConditions,
      sort: overrides.sort !== undefined ? overrides.sort : sortMode,
      view: overrides.view !== undefined ? overrides.view : viewMode,
      maxPrice: overrides.maxPrice !== undefined ? overrides.maxPrice : maxPrice,
    };
    const sp = new URLSearchParams();
    if (next.q && next.q.trim()) sp.set("q", next.q.trim());
    if (next.brand.length) sp.set("brand", next.brand.join(","));
    if (next.condition.length) sp.set("condition", next.condition.join(","));
    if (next.sort && next.sort !== "relevance") sp.set("sort", next.sort);
    if (next.view && next.view !== "grid") sp.set("view", next.view);
    if (next.maxPrice && next.maxPrice < 200000) sp.set("maxPrice", String(next.maxPrice));
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Base scope for facets (before secondary filters)
  const scopeProducts = useMemo(
    () =>
      filterAndSortProducts({
        products: ALL_PRODUCTS,
        categorySlug,
        subcategorySlug,
      }),
    [categorySlug, subcategorySlug]
  );

  const facets = useMemo(() => getFacetsForProducts(scopeProducts), [scopeProducts]);
  const categoryCounts = useMemo(() => getProductCountsByCategory(), []);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts({
        products: ALL_PRODUCTS,
        categorySlug,
        subcategorySlug,
        brands: selectedBrands,
        conditions: selectedConditions,
        specFilters,
        maxPrice,
        search: searchInput,
        sort: sortMode,
      }),
    [
      categorySlug,
      subcategorySlug,
      selectedBrands,
      selectedConditions,
      specFilters,
      maxPrice,
      searchInput,
      sortMode,
    ]
  );

  const paginatedProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = filteredProducts.length > visibleCount;

  const toggleBrand = (brand) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    setSelectedBrands(next);
    updateUrlParams({ brand: next });
  };

  const toggleCondition = (cond) => {
    const next = selectedConditions.includes(cond)
      ? selectedConditions.filter((c) => c !== cond)
      : [...selectedConditions, cond];
    setSelectedConditions(next);
    updateUrlParams({ condition: next });
  };

  const toggleSpec = (key, val) => {
    setSpecFilters((prev) => {
      const current = prev[key] || [];
      const nextVals = current.includes(val)
        ? current.filter((v) => v !== val)
        : [...current, val];
      return { ...prev, [key]: nextVals };
    });
  };

  const clearAllFilters = () => {
    setSelectedBrands([]);
    setSelectedConditions([]);
    setSpecFilters({});
    setMaxPrice(200000);
    setSearchInput("");
    setSortMode("relevance");
    setVisibleCount(PAGE_SIZE);
    updateUrlParams({
      q: "",
      brand: [],
      condition: [],
      sort: "relevance",
      maxPrice: 200000,
    });
    showToast("All filters cleared");
  };

  const activeChips = [];
  if (searchInput.trim()) {
    activeChips.push({
      id: "q",
      label: `Search: "${searchInput.trim()}"`,
      onRemove: () => {
        setSearchInput("");
        updateUrlParams({ q: "" });
      },
    });
  }
  for (const b of selectedBrands) {
    activeChips.push({
      id: `brand-${b}`,
      label: `Brand: ${b}`,
      onRemove: () => toggleBrand(b),
    });
  }
  for (const c of selectedConditions) {
    activeChips.push({
      id: `cond-${c}`,
      label: `Condition: ${c}`,
      onRemove: () => toggleCondition(c),
    });
  }
  if (maxPrice < 200000) {
    activeChips.push({
      id: "price",
      label: `Max: ${formatINR(maxPrice)}`,
      onRemove: () => {
        setMaxPrice(200000);
        updateUrlParams({ maxPrice: 200000 });
      },
    });
  }
  for (const [k, vals] of Object.entries(specFilters)) {
    for (const v of vals) {
      activeChips.push({
        id: `spec-${k}-${v}`,
        label: `${k}: ${v}`,
        onRemove: () => toggleSpec(k, v),
      });
    }
  }

  const recentlyViewedProducts = useMemo(() => {
    if (!recentlyViewedSlugs.length) return ALL_PRODUCTS.slice(0, 4);
    const list = recentlyViewedSlugs
      .map((s) => ALL_PRODUCTS.find((p) => p.slug === s))
      .filter(Boolean);
    return list.length ? list.slice(0, 4) : ALL_PRODUCTS.slice(0, 4);
  }, [recentlyViewedSlugs]);

  const filterSidebarContent = (
    <div className="flex flex-col gap-6">
      {/* Search within current view */}
      <div>
        <label
          htmlFor="catalogue-inline-search"
          className="font-label text-label-sm text-muted-text block mb-2"
        >
          {mode === "search" ? "SEARCH CATALOGUE" : "FILTER BY KEYWORD"}
        </label>
        <div className="flex items-center gap-1.5">
          <input
            id="catalogue-inline-search"
            type="search"
            value={searchInput}
            onChange={(e) => {
              const v = e.target.value;
              setSearchInput(v);
              updateUrlParams({ q: v });
            }}
            placeholder="Name, brand, or spec..."
            className="w-full rounded-sm bg-surface border border-outline-variant px-3 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                updateUrlParams({ q: "" });
              }}
              aria-label="Clear keyword filter"
              className="w-9 h-9 rounded-sm border border-outline-variant bg-surface flex items-center justify-center shrink-0 hover:bg-surface-container-high"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Links */}
      <div className="flex flex-col gap-1.5">
        <p className="font-label text-label-sm text-muted-text mb-1">CATEGORIES</p>
        <Link
          href="/shop"
          className={`flex items-center justify-between px-2.5 py-1.5 rounded-sm text-body-sm transition-colors ${
            mode === "shop"
              ? "bg-deep-charcoal text-on-deep-charcoal"
              : "hover:bg-surface"
          }`}
        >
          <span>All Products</span>
          <span className="font-mono text-mono-sm opacity-75">{categoryCounts.all}</span>
        </Link>
        {CATEGORIES.map((cat) => {
          const isCurrent = categorySlug === cat.slug;
          return (
            <Link
              key={cat.slug}
              href={`/categories/${cat.slug}`}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-sm text-body-sm transition-colors ${
                isCurrent
                  ? "bg-deep-charcoal text-on-deep-charcoal"
                  : "hover:bg-surface"
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="font-mono text-mono-sm opacity-75">
                {categoryCounts[cat.slug] ?? 0}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Brands */}
      {facets.brands.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-label text-label-sm text-muted-text">BRAND</p>
          <div className="grid grid-cols-1 gap-1.5 text-body-sm">
            {facets.brands.map((brand) => (
              <label key={brand} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                  className="rounded-sm text-primary focus:ring-primary"
                />
                <span className="truncate">{brand}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Conditions */}
      {facets.conditions.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="font-label text-label-sm text-muted-text">CONDITION</p>
          <div className="flex flex-col gap-1.5 text-body-sm">
            {facets.conditions.map((cond) => (
              <label key={cond} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedConditions.includes(cond)}
                  onChange={() => toggleCondition(cond)}
                  className="rounded-sm text-primary focus:ring-primary"
                />
                <span>{cond}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Category-Specific Spec Filters */}
      {Object.entries(facets.specs).map(([specKey, values]) => (
        <div key={specKey} className="flex flex-col gap-2">
          <p className="font-label text-label-sm text-muted-text uppercase">
            {specKey}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {values.map((val) => {
              const active = (specFilters[specKey] || []).includes(val);
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => toggleSpec(specKey, val)}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm border transition-colors ${
                    active
                      ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                      : "bg-surface text-on-surface border-outline-variant hover:border-deep-charcoal"
                  }`}
                >
                  {val}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Price Range */}
      {scopeProducts.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-label text-label-sm text-muted-text">MAX SAMPLE PRICE</p>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">
              {formatINR(maxPrice)}
            </span>
          </div>
          <input
            type="range"
            min={10000}
            max={200000}
            step={5000}
            value={Math.min(200000, Math.max(10000, maxPrice))}
            onChange={(e) => {
              const v = Number(e.target.value);
              setMaxPrice(v);
              updateUrlParams({ maxPrice: v });
            }}
            aria-label="Maximum sample price"
            className="w-full accent-primary"
          />
        </div>
      )}
    </div>
  );

  // Hero metadata based on mode
  const heroTitle =
    mode === "search"
      ? searchInput.trim()
        ? `Results for "${searchInput.trim()}"`
        : "Search the Catalogue"
      : subcategory
      ? subcategory.name
      : category
      ? category.name
      : "Every Appliance. Every Room.";

  const heroDescription =
    mode === "search"
      ? "Searching names, brands, categories and available specifications across all Stitch V3 demo records."
      : category
      ? category.description
      : "Explore all available Stitch V3 demo products across mobiles, laptops, home appliances, TVs and audio. Sample retail prices shown.";

  const heroBadge =
    mode === "search"
      ? "INTELLIGENT SEARCH · DEMO CATALOGUE"
      : subcategory
      ? `${category.name.toUpperCase()} · ${subcategory.name.toUpperCase()}`
      : category
      ? `${category.name.toUpperCase()} · ${scopeProducts.length} DEMO ${scopeProducts.length === 1 ? "ITEM" : "ITEMS"}`
      : `FULL DEMO CATALOGUE · ${ALL_PRODUCTS.length} ENTRIES`;

  const heroAccent = category ? `${category.accentBg} ${category.accentText}` : "bg-warm-cream text-on-warm-cream";
  const heroImage = category ? category.heroImage : "/images/stitch/stitch-04-d3e3d928c6ba.jpg";
  const heroImage2 = category ? category.secondaryImage : "/images/products/smart-tv.jpg";

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-8 sm:gap-10 pb-24 lg:pb-12">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 font-label text-label-sm text-muted-text flex-wrap"
      >
        <Link href="/" className="hover:text-on-surface">
          Home
        </Link>
        <span>/</span>
        {mode === "search" ? (
          <span className="text-on-surface">Search</span>
        ) : (
          <>
            <Link
              href="/shop"
              className={category ? "hover:text-on-surface" : "text-on-surface"}
            >
              Shop All
            </Link>
            {category && (
              <>
                <span>/</span>
                <Link
                  href={`/categories/${category.slug}`}
                  className={subcategory ? "hover:text-on-surface" : "text-on-surface"}
                >
                  {category.name}
                </Link>
              </>
            )}
            {subcategory && (
              <>
                <span>/</span>
                <span className="text-on-surface">{subcategory.name}</span>
              </>
            )}
          </>
        )}
      </nav>

      {/* Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-outline-variant">
        <div className={`lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-5 ${heroAccent}`}>
          <div className="flex flex-col gap-3">
            <span
              className={`inline-flex self-start px-3 py-1 rounded-full font-label text-label-sm ${
                category?.badgeBg || "bg-primary text-on-primary"
              }`}
            >
              {heroBadge}
            </span>
            <h1 className="font-display text-display-md-mobile sm:text-display-lg text-balance">
              {heroTitle}
            </h1>
            <p className="font-body text-body-md sm:text-body-lg max-w-prose opacity-90">
              {heroDescription}
            </p>
          </div>

          {category && (
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href={`/categories/${category.slug}`}
                className={`px-4 py-2 rounded-full font-label text-label-sm transition-colors ${
                  !subcategory
                    ? "bg-deep-charcoal text-on-deep-charcoal"
                    : "bg-surface text-on-surface border border-outline-variant hover:border-deep-charcoal"
                }`}
              >
                All {category.name}
              </Link>
              {category.subcategories.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/categories/${category.slug}/${sub.slug}`}
                  className={`px-4 py-2 rounded-full font-label text-label-sm transition-colors ${
                    subcategory?.slug === sub.slug
                      ? "bg-deep-charcoal text-on-deep-charcoal"
                      : "bg-surface text-on-surface border border-outline-variant hover:border-deep-charcoal"
                  }`}
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          )}

          {!category && mode === "shop" && (
            <div className="flex items-center gap-2 flex-wrap">
              {CATEGORIES.slice(0, 5).map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/categories/${cat.slug}`}
                  className="px-4 py-2 rounded-full bg-surface border border-outline-variant font-label text-label-sm text-on-surface hover:bg-soft-lavender transition-colors"
                >
                  {cat.name} ({categoryCounts[cat.slug] ?? 0})
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-soft-lavender p-5 sm:p-8 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 gap-3">
            <img
              src={heroImage}
              alt={heroTitle}
              className="w-full h-36 object-cover rounded-DEFAULT"
            />
            <img
              src={heroImage2}
              alt={`${heroTitle} preview`}
              className="w-full h-36 object-cover rounded-DEFAULT"
            />
          </div>
          <div className="rounded-DEFAULT bg-surface p-4 flex items-center justify-between gap-4 border border-outline-variant">
            <div>
              <p className="font-label text-label-sm text-muted-text">DEMO STATUS</p>
              <p className="font-headline text-label-lg sm:text-headline-sm text-on-surface mt-0.5">
                Sample Stitch V3 data · Prices shown with *
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm shrink-0">
              {filteredProducts.length} Found
            </span>
          </div>
        </div>
      </section>

      {/* Main Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <aside
          aria-label="Product filters"
          className="hidden lg:flex lg:col-span-3 sticky top-32 rounded-lg bg-surface-container border border-outline-variant p-5 flex-col gap-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">Filters</h2>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-label text-label-sm text-on-surface underline"
              >
                Clear All
              </button>
            )}
          </div>
          {filterSidebarContent}
        </aside>

        <div className="lg:col-span-9 flex flex-col gap-5">
          {/* Toolbar */}
          <div className="rounded-DEFAULT bg-surface-container border border-outline-variant px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <p className="font-label text-label-md text-on-surface">
                Showing {paginatedProducts.length} of {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "demo item" : "demo items"}
              </p>
              <span className="px-2.5 py-0.5 rounded-full bg-warm-cream text-on-warm-cream font-label text-label-sm">
                Demo Pricing
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-deep-charcoal font-label text-label-sm bg-surface"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>

              <select
                aria-label="Sort products"
                value={sortMode}
                onChange={(e) => {
                  const v = e.target.value;
                  setSortMode(v);
                  updateUrlParams({ sort: v });
                }}
                className="rounded-full bg-surface border border-outline-variant px-3.5 py-1.5 font-label text-label-sm text-on-surface focus:border-deep-charcoal focus:ring-0"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Sort: Newest</option>
              </select>

              <div className="hidden sm:flex items-center border border-outline-variant rounded-full p-0.5 bg-surface">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("grid");
                    updateUrlParams({ view: "grid" });
                  }}
                  aria-label="Grid view"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    viewMode === "grid"
                      ? "bg-deep-charcoal text-on-deep-charcoal"
                      : "text-muted-text"
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode("list");
                    updateUrlParams({ view: "list" });
                  }}
                  aria-label="List view"
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    viewMode === "list"
                      ? "bg-deep-charcoal text-on-deep-charcoal"
                      : "text-muted-text"
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {activeChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-soft-lavender text-on-soft-lavender font-label text-label-sm hover:opacity-90 transition-opacity"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-label text-label-sm text-on-surface underline ml-1"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* Product Grid or Designed Empty State */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-outline-variant bg-warm-cream p-8 sm:p-12 text-center flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-surface border border-outline-variant flex items-center justify-center">
                {mode === "search" ? (
                  <SearchX className="w-7 h-7 text-on-surface" />
                ) : (
                  <PackageOpen className="w-7 h-7 text-on-surface" />
                )}
              </div>
              <h2 className="font-display text-headline-lg text-on-warm-cream">
                {mode === "search"
                  ? "No matching demo products found"
                  : scopeProducts.length === 0
                  ? `No demo products listed in ${subcategory?.name || category?.name} yet`
                  : "No products match your active filters"}
              </h2>
              <p className="font-body text-body-md text-on-warm-cream max-w-lg">
                {scopeProducts.length === 0 && mode !== "search"
                  ? "This category route is ready for future backend integration. To keep the catalogue honest, no placeholder products were invented for this category."
                  : "Try clearing a filter or exploring popular demo categories below."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {activeChips.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md"
                  >
                    Clear Filters
                  </button>
                )}
                <Link
                  href="/shop"
                  className="px-6 py-2.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md"
                >
                  Browse All {ALL_PRODUCTS.length} Demo Products
                </Link>
              </div>

              {/* Recommendations */}
              <div className="w-full pt-6 mt-2 border-t border-outline-variant text-left">
                <p className="font-label text-label-sm text-on-warm-cream mb-3 text-center">
                  RECOMMENDED DEMO ITEMS
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {ALL_PRODUCTS.slice(0, 4).map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="rounded-lg bg-surface border border-outline-variant p-3 hover:border-deep-charcoal transition-colors"
                    >
                      <img
                        src={p.image}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-28 object-cover rounded-sm mb-2"
                      />
                      <p className="font-headline text-label-md text-on-surface truncate">
                        {p.title}
                      </p>
                      <p className="font-mono text-mono-sm text-muted-text tabular-nums">
                        {formatINR(p.price)}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 items-stretch"
                    : "grid grid-cols-1 gap-4"
                }
              >
                {paginatedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="shop"
                    viewMode={viewMode}
                    searchQuery={searchInput}
                  />
                ))}
              </div>

              {/* Pagination / Load More */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-outline-variant">
                <p className="font-body text-body-sm text-muted-text">
                  Displaying {paginatedProducts.length} of {filteredProducts.length} demo entries
                </p>
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md hover:bg-primary/90 transition-colors"
                  >
                    Load More Products
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Recently Viewed Strip */}
      <section className="flex flex-col gap-5 pt-4 border-t border-outline-variant">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
            Recently Viewed Products
          </h2>
          <Link href="/shop" className="font-label text-label-md text-on-surface underline shrink-0">
            All Demo Products →
          </Link>
        </div>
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

      {/* Mobile Bottom Sheet Filter Drawer */}
      <AnimatePresence>
        {filterSheetOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-deep-charcoal/60 flex items-end"
            onClick={() => setFilterSheetOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter catalogue"
              initial={prefersReduced ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={prefersReduced ? undefined : { y: "100%" }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-xl bg-surface p-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Filter Catalogue
                </h2>
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(false)}
                  aria-label="Close filters"
                  className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center"
                >
                  <X className="w-[18px] h-[18px]" />
                </button>
              </div>
              {filterSidebarContent}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-5 py-3 rounded-full border border-outline-variant font-label text-label-md"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(false)}
                  className="flex-1 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
                >
                  Show {filteredProducts.length} Items
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
