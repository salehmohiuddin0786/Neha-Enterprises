"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  User,
  Heart,
  ArrowLeftRight,
  ShoppingBag,
  Cpu,
  Menu,
  X,
  ChevronDown,
  Clock,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { HighlightText } from "@/components/ui/HighlightText";
import { CATEGORIES, getCategoryBySlug } from "@/data/categories";
import {
  NAV_ITEMS,
  POPULAR_CATEGORY_LINKS,
  POPULAR_SEARCHES,
} from "@/data/navigation";
import { getSearchSuggestions } from "@/services/catalogueService";
import { useStore } from "@/hooks/useStore";
import { useScrollHeader } from "@/hooks/useScrollHeader";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { formatINR } from "@/lib/format";

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const isScrolled = useScrollHeader(16);
  const prefersReduced = useReducedMotion();
  const {
    cartCount,
    wishlistCount,
    compareCount,
    demoSession,
    unreadNotificationCount,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    setIsCartOpen,
    setIsCompareOpen,
    setIsWishlistOpen,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [megaKey, setMegaKey] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const suggestions = useMemo(
    () => getSearchSuggestions(searchQuery, 5),
    [searchQuery]
  );

  // Build flat keyboard-navigable list for desktop search dropdown
  const keyboardItems = useMemo(() => {
    const list = [];
    if (searchQuery.trim()) {
      for (const p of suggestions.products) {
        list.push({ type: "product", label: p.title, href: `/products/${p.slug}` });
      }
      for (const c of suggestions.categories) {
        list.push({ type: "category", label: c.label, href: c.href });
      }
    } else {
      for (const term of recentSearches) {
        list.push({ type: "query", label: term, href: `/search?q=${encodeURIComponent(term)}` });
      }
      for (const term of POPULAR_SEARCHES) {
        list.push({ type: "query", label: term, href: `/search?q=${encodeURIComponent(term)}` });
      }
    }
    return list;
  }, [searchQuery, suggestions, recentSearches]);

  const activeMegaCategory =
    megaKey && megaKey !== "all" ? getCategoryBySlug(megaKey) : null;

  const navigateToSearch = (rawTerm) => {
    const q = String(rawTerm || "").trim();
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setActiveSuggestionIdx(-1);
    if (q) {
      addRecentSearch(q);
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/search");
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (activeSuggestionIdx >= 0 && keyboardItems[activeSuggestionIdx]) {
      const picked = keyboardItems[activeSuggestionIdx];
      setSearchFocused(false);
      setActiveSuggestionIdx(-1);
      if (picked.type === "query") {
        setSearchQuery(picked.label);
        addRecentSearch(picked.label);
      }
      router.push(picked.href);
      return;
    }
    navigateToSearch(searchQuery);
  };

  const handleSearchKeyDown = (e) => {
    if (!searchFocused && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setSearchFocused(true);
      return;
    }
    if (e.key === "Escape") {
      setSearchFocused(false);
      setActiveSuggestionIdx(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestionIdx((idx) =>
        keyboardItems.length ? (idx + 1) % keyboardItems.length : -1
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestionIdx((idx) =>
        keyboardItems.length
          ? (idx - 1 + keyboardItems.length) % keyboardItems.length
          : -1
      );
    }
  };

  return (
    <header
      id="main-header"
      className={`sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant transition-all duration-state-change ${
        isScrolled ? "shadow-sm" : ""
      }`}
      onMouseLeave={() => setMegaKey(null)}
    >
      {/* Main Nav Row */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-6">
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <BrandLogo />
        </div>

        {/* Desktop Search Bar */}
        <form
          role="search"
          className="relative flex-1 max-w-2xl hidden lg:block"
          onSubmit={handleSearchSubmit}
        >
          <div className="flex items-center rounded-full bg-surface-container border border-outline-variant px-4 py-2 focus-within:border-deep-charcoal transition-colors">
            <Search className="w-5 h-5 text-muted-text mr-2.5 shrink-0" />
            <input
              id="v3-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveSuggestionIdx(-1);
              }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onKeyDown={handleSearchKeyDown}
              aria-label="What are you looking for today?"
              placeholder="Search products, brands, categories, specs..."
              role="combobox"
              aria-expanded={searchFocused}
              aria-autocomplete="list"
              aria-controls="v3-search-dropdown"
              className="w-full bg-transparent border-none text-body-md text-on-surface placeholder-muted-text focus:ring-0 p-0"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setSearchQuery("");
                  setActiveSuggestionIdx(-1);
                }}
                className="mr-1.5 w-6 h-6 rounded-full hover:bg-surface-container-high flex items-center justify-center text-muted-text"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="ml-1 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90 transition-colors shrink-0"
            >
              Search
            </button>
          </div>

          <AnimatePresence>
            {searchFocused && (
              <motion.div
                id="v3-search-dropdown"
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: 4 }}
                transition={{ duration: 0.16 }}
                className="absolute left-0 right-0 mt-2 rounded-DEFAULT bg-surface border border-outline-variant p-4 z-50 shadow-xl"
              >
                {searchQuery.trim() ? (
                  <div className="grid grid-cols-12 gap-4">
                    <div className="col-span-8">
                      <p className="font-label text-label-sm text-muted-text mb-2">
                        MATCHING DEMO PRODUCTS ({suggestions.products.length})
                      </p>
                      {suggestions.products.length === 0 ? (
                        <p className="font-body text-body-sm text-muted-text py-2">
                          No direct matches for &ldquo;{searchQuery}&rdquo;. Press Enter to view recommendations.
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-1">
                          {suggestions.products.map((p, idx) => (
                            <li key={p.id}>
                              <Link
                                href={`/products/${p.slug}`}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  addRecentSearch(searchQuery);
                                  setSearchFocused(false);
                                }}
                                className={`flex items-center gap-3 px-2.5 py-2 rounded-sm transition-colors ${
                                  activeSuggestionIdx === idx
                                    ? "bg-warm-cream"
                                    : "hover:bg-warm-cream"
                                }`}
                              >
                                <img
                                  src={p.image}
                                  alt={p.title}
                                  className="w-10 h-10 rounded-sm object-cover shrink-0 bg-surface-container"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-headline text-label-lg text-on-surface truncate">
                                    <HighlightText text={p.title} query={searchQuery} />
                                  </p>
                                  <p className="font-body text-body-sm text-muted-text truncate">
                                    <HighlightText text={`${p.brand} · ${p.subcategory}`} query={searchQuery} />
                                  </p>
                                </div>
                                <span className="font-mono text-mono-sm text-on-surface tabular-nums shrink-0">
                                  {formatINR(p.price)}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="col-span-4 border-l border-outline-variant pl-4">
                      <p className="font-label text-label-sm text-muted-text mb-2">
                        CATEGORIES
                      </p>
                      <ul className="flex flex-col gap-1 text-body-sm">
                        {(suggestions.categories.length
                          ? suggestions.categories
                          : POPULAR_CATEGORY_LINKS.slice(0, 4)
                        ).map((cat) => (
                          <li key={cat.href}>
                            <Link
                              href={cat.href}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => setSearchFocused(false)}
                              className="block px-2.5 py-1.5 rounded-sm hover:bg-soft-lavender transition-colors"
                            >
                              <HighlightText text={cat.label} query={searchQuery} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-label text-label-sm text-muted-text">
                          RECENT SEARCHES
                        </p>
                        {recentSearches.length > 0 && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={clearRecentSearches}
                            className="font-label text-label-sm text-muted-text underline hover:text-on-surface"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {recentSearches.length === 0 ? (
                        <p className="font-body text-body-sm text-muted-text py-1">
                          Your recent searches will appear here.
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-1 text-body-sm text-on-surface">
                          {recentSearches.map((term, idx) => (
                            <li key={term}>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setSearchQuery(term);
                                  navigateToSearch(term);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-sm flex items-center gap-2 transition-colors ${
                                  activeSuggestionIdx === idx
                                    ? "bg-warm-cream"
                                    : "hover:bg-warm-cream"
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5 text-muted-text shrink-0" />
                                <span className="truncate">{term}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-muted-text mb-2">
                        POPULAR SEARCHES
                      </p>
                      <ul className="flex flex-col gap-1 text-body-sm text-on-surface">
                        {POPULAR_SEARCHES.map((term) => (
                          <li key={term}>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                setSearchQuery(term);
                                navigateToSearch(term);
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-sm hover:bg-soft-lavender transition-colors"
                            >
                              {term}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <Link
            href={demoSession ? "/account" : "/login"}
            className="hidden lg:inline-flex relative items-center gap-1.5 px-3 py-2 rounded-full hover:bg-surface-container-high text-on-surface font-label text-label-md transition-colors"
          >
            <User className="w-5 h-5" />
            <span>{demoSession ? "Account" : "Sign In"}</span>
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary" aria-label={`${unreadNotificationCount} unread notifications`} />
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsWishlistOpen(true)}
            aria-label={`Wishlist (${wishlistCount} saved)`}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-outline-variant flex items-center justify-center text-on-surface hover:bg-warm-cream transition-colors"
          >
            <Heart className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm flex items-center justify-center tabular-nums">
              {wishlistCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCompareOpen((v) => !v)}
            aria-label={`Compare products (${compareCount})`}
            className="hidden sm:flex relative w-10 h-10 rounded-full border border-outline-variant items-center justify-center text-on-surface hover:bg-soft-lavender transition-colors"
          >
            <ArrowLeftRight className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm flex items-center justify-center tabular-nums">
              {compareCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-md hover:bg-deep-charcoal/90 transition-colors"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
            <span className="hidden sm:inline">Cart</span>
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Mobile / Tablet Search */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden border-t border-outline-variant bg-surface"
          >
            <form onSubmit={handleSearchSubmit} className="px-4 py-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, brands, specs..."
                  aria-label="Search products"
                  className="flex-1 rounded-full bg-surface-container border border-outline-variant px-4 py-2 text-body-md text-on-surface focus:border-deep-charcoal focus:ring-0"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm shrink-0"
                >
                  Go
                </button>
              </div>
              {searchQuery.trim() && suggestions.products.length > 0 && (
                <ul className="flex flex-col gap-1 border-t border-outline-variant pt-2">
                  {suggestions.products.slice(0, 3).map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/products/${p.slug}`}
                        onClick={() => {
                          addRecentSearch(searchQuery);
                          setMobileSearchOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm hover:bg-warm-cream text-body-sm"
                      >
                        <span className="truncate font-label">
                          <HighlightText text={p.title} query={searchQuery} />
                        </span>
                        <span className="font-mono text-mono-sm tabular-nums shrink-0">
                          {formatINR(p.price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible Tablet / Mobile Nav Drawer with Nested Subcategories */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            aria-label="Mobile navigation menu"
            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
            className="lg:hidden overflow-y-auto max-h-[75vh] border-t border-outline-variant bg-surface"
          >
            <div className="px-4 py-4 flex flex-col gap-1.5 font-label text-label-md">
              <div className="grid grid-cols-2 gap-2 pb-3 mb-2 border-b border-outline-variant">
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-DEFAULT bg-surface-container-high text-on-surface text-center"
                >
                  Shop All
                </Link>
                <Link
                  href="/build-pc"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3.5 py-2.5 rounded-DEFAULT bg-tertiary text-on-tertiary inline-flex items-center justify-center gap-1.5"
                >
                  <Cpu className="w-4 h-4 shrink-0" />
                  <span>Build a PC</span>
                </Link>
              </div>

              {CATEGORIES.map((cat) => {
                const expanded = expandedMobileCat === cat.slug;
                return (
                  <div
                    key={cat.slug}
                    className="rounded-DEFAULT border border-outline-variant/70 overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <Link
                        href={`/categories/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 px-3.5 py-2.5 text-on-surface hover:bg-surface-container"
                      >
                        {cat.name}
                      </Link>
                      <button
                        type="button"
                        aria-label={`Toggle ${cat.name} subcategories`}
                        aria-expanded={expanded}
                        onClick={() =>
                          setExpandedMobileCat(expanded ? null : cat.slug)
                        }
                        className="px-3 py-2.5 text-muted-text hover:text-on-surface border-l border-outline-variant/60"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>
                    {expanded && (
                      <div className="bg-surface-container px-3.5 py-2 grid grid-cols-1 sm:grid-cols-2 gap-1 border-t border-outline-variant/60">
                        {cat.subcategories.map((sub) => (
                          <Link
                            key={sub.slug}
                            href={`/categories/${cat.slug}/${sub.slug}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="py-1.5 font-body text-body-sm text-muted-text hover:text-on-surface"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Desktop Category Navigation Bar */}
      <nav aria-label="Category navigation" className="hidden lg:block border-t border-outline-variant bg-surface">
        <div className="max-w-[1440px] mx-auto px-6 py-2 flex items-center justify-between gap-4">
          <ul className="flex items-center gap-5 flex-wrap">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && item.href.startsWith("/categories/") && pathname.startsWith(item.href));
              return (
                <li key={item.label}>
                  {item.megaKey ? (
                    <Link
                      href={item.href}
                      onMouseEnter={() => setMegaKey(item.megaKey)}
                      onFocus={() => setMegaKey(item.megaKey)}
                      className={`font-label text-label-md transition-colors ${
                        item.isBadge
                          ? "px-2.5 py-1 rounded-full bg-secondary text-on-secondary hover:opacity-90"
                          : `text-on-surface hover:text-primary ${
                              isActive
                                ? "underline decoration-primary decoration-2 underline-offset-4"
                                : ""
                            }`
                      }`}
                    >
                      {item.label}
                    </Link>
                  ) : item.isHighlight ? (
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-md hover:opacity-90 transition-opacity"
                    >
                      <Cpu className="w-4 h-4" />
                      {item.label}
                    </Link>
                  ) : (
                    <Link
                      href={item.href}
                      className="font-label text-label-md text-on-surface hover:text-primary transition-colors"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Desktop Mega Menu with Nested Subcategories */}
        <AnimatePresence>
          {megaKey && (
            <motion.div
              id="v3-mega-menu"
              initial={prefersReduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="border-t border-outline-variant bg-surface shadow-lg"
            >
              <div className="max-w-[1440px] mx-auto px-6 py-6 grid grid-cols-12 gap-6">
                {activeMegaCategory ? (
                  <>
                    <div className="col-span-4 flex flex-col gap-2">
                      <Link
                        href={`/categories/${activeMegaCategory.slug}`}
                        onClick={() => setMegaKey(null)}
                        className="font-headline text-headline-sm text-on-surface hover:text-primary"
                      >
                        {activeMegaCategory.name} →
                      </Link>
                      <ul className="grid grid-cols-2 gap-1.5 font-body text-body-sm text-muted-text">
                        {activeMegaCategory.subcategories.map((sub) => (
                          <li key={sub.slug}>
                            <Link
                              href={`/categories/${activeMegaCategory.slug}/${sub.slug}`}
                              onClick={() => setMegaKey(null)}
                              className="hover:text-on-surface transition-colors"
                            >
                              {sub.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="col-span-2 flex flex-col gap-2">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        Browse All
                      </h3>
                      <div className="flex flex-col gap-1.5 font-label text-label-sm text-muted-text">
                        <Link href="/shop" onClick={() => setMegaKey(null)} className="hover:text-on-surface">
                          Shop All Products
                        </Link>
                        <Link href="/categories/pc-components" onClick={() => setMegaKey(null)} className="hover:text-on-surface">
                          PC Components
                        </Link>
                        <Link href="/search" onClick={() => setMegaKey(null)} className="hover:text-on-surface">
                          Search Catalogue
                        </Link>
                      </div>
                    </div>
                    <div
                      className={`col-span-6 rounded-DEFAULT p-5 flex items-center justify-between gap-4 ${activeMegaCategory.accentBg} ${activeMegaCategory.accentText}`}
                    >
                      <div>
                        <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${activeMegaCategory.badgeBg}`}>
                          {activeMegaCategory.name.toUpperCase()}
                        </span>
                        <h4 className="font-headline text-headline-md mt-2">
                          Explore {activeMegaCategory.name}
                        </h4>
                        <p className="font-body text-body-sm mt-1 opacity-90 max-w-xs">
                          {activeMegaCategory.description}
                        </p>
                        <Link
                          href={`/categories/${activeMegaCategory.slug}`}
                          onClick={() => setMegaKey(null)}
                          className="inline-block mt-3 font-label text-label-md underline"
                        >
                          View Category →
                        </Link>
                      </div>
                      <img
                        src={activeMegaCategory.heroImage}
                        alt={activeMegaCategory.heroImageAlt}
                        className="w-40 h-28 object-cover rounded-DEFAULT shrink-0"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="col-span-4 flex flex-col gap-2">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        All Categories
                      </h3>
                      <ul className="grid grid-cols-2 gap-1.5 font-body text-body-sm text-muted-text">
                        {CATEGORIES.map((cat) => (
                          <li key={cat.slug}>
                            <Link
                              href={`/categories/${cat.slug}`}
                              onClick={() => setMegaKey(null)}
                              className="hover:text-on-surface transition-colors"
                            >
                              {cat.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="col-span-2 flex flex-col gap-2">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        Featured Brands
                      </h3>
                      <div className="grid grid-cols-1 gap-1.5 font-label text-label-sm text-on-surface">
                        {["Godrej", "LG", "Whirlpool", "AIWA"].map((brand) => (
                          <Link
                            key={brand}
                            href={`/shop?brand=${encodeURIComponent(brand)}`}
                            onClick={() => setMegaKey(null)}
                            className="px-3 py-1.5 rounded-sm bg-surface-container-high hover:bg-warm-cream transition-colors"
                          >
                            {brand}
                          </Link>
                        ))}
                      </div>
                    </div>
                    <div className="col-span-6 rounded-DEFAULT bg-soft-lavender p-5 flex items-center justify-between gap-4">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
                          DIGITAL PLAYGROUND
                        </span>
                        <h4 className="font-headline text-headline-md text-on-soft-lavender mt-2">
                          Custom PC Lab
                        </h4>
                        <p className="font-body text-body-sm text-on-soft-lavender mt-1">
                          Explore gaming, office, and creator workstation builds.
                        </p>
                        <Link
                          href="/build-pc"
                          onClick={() => setMegaKey(null)}
                          className="inline-block mt-3 font-label text-label-md text-on-soft-lavender underline"
                        >
                          Start Building →
                        </Link>
                      </div>
                      <img
                        src="/images/stitch/stitch-01-874d5d72d38f.jpg"
                        alt="Custom PC"
                        className="w-40 h-28 object-cover rounded-DEFAULT shrink-0"
                      />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
