"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { INITIAL_CART_ITEMS, INITIAL_COMPARE_ITEMS } from "@/data/products";
import {
  buildCartItemKey,
  calculateCartSummary,
  getSelectedCartItems,
  upsertCartItem,
} from "@/lib/cartMath";
import { MAX_COMPARE_ITEMS } from "@/lib/compareUtils";
import {
  readVersionedStorage,
  removeStorageKey,
  writeVersionedStorage,
} from "@/lib/storage";
import {
  createSavedBuildRecord,
  deleteSavedBuild,
  duplicateSavedBuild,
  renameSavedBuild,
} from "@/lib/pcBuildStorage";
import {
  buildDemoOrderSnapshot,
  generateDemoOrderReference,
} from "@/lib/orderWorkflow";
import {
  createDemoSession,
  isDemoSessionExpired,
} from "@/services/accountAuthService";
import {
  applyDefaultAddress,
  countUnreadNotifications,
  createDefaultPreferences,
  getAccountStorageKey,
} from "@/services/accountDataService";

export const StoreContext = createContext(null);

const STORAGE_KEYS = {
  cart: "neha_v3_cart",
  savedForLater: "neha_v3_saved_for_later",
  wishlist: "neha_v3_wishlist",
  compare: "neha_v3_compare",
  recentSearches: "neha_v3_recent_searches",
  recentlyViewed: "neha_v3_recently_viewed",
  currentBuild: "neha_v3_pc_build_current",
  savedBuilds: "neha_v3_pc_builds_saved",
  selectedVariants: "neha_v3_selected_variants",
  buyNow: "neha_v3_buy_now_session",
  demoOrders: "neha_v3_demo_orders",
  demoSession: "neha_v3_demo_session",
};

const DEFAULT_RECENT_SEARCHES = ["Nebula X1 Pro 5G", "Frost-Free 265L"];
const DEFAULT_WISHLIST = ["nebula-x1-pro-5g", "aether-studio-anc"];
const DEFAULT_PC_BUILD = {
  name: "My Custom PC Build",
  mode: "gaming",
  budget: 85000,
  slots: {},
  fixtureMode: false,
};

function dedupeIds(list) {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.filter((id) => typeof id === "string" && id.trim())));
}

function normalizeCartList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((it) => it && !it.isTestFixture && !it.buildMeta?.fixtureMode)
    .map((it) => ({
      ...it,
      cartKey: it.cartKey || it.id,
      selected: it.selected !== false,
      quantity: Math.max(1, Number(it.quantity) || 1),
    }));
}

function normalizeCompareList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const id = item?.id || item?.slug;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      slug: item.slug || id,
      name: item.name || item.title || "Demo Product",
      image: item.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
      price: Number(item.price) || 0,
      specs: item.specs || "",
      categorySlug: item.categorySlug || null,
    });
  }
  return out.slice(-MAX_COMPARE_ITEMS);
}

export function StoreProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => normalizeCartList(INITIAL_CART_ITEMS));
  const [savedForLaterItems, setSavedForLaterItems] = useState([]);
  const [lastRemovedCartItem, setLastRemovedCartItem] = useState(null);
  const [wishlistIds, setWishlistIds] = useState(DEFAULT_WISHLIST);
  const [compareItems, setCompareItems] = useState(INITIAL_COMPARE_ITEMS);
  const [recentSearches, setRecentSearches] = useState(DEFAULT_RECENT_SEARCHES);
  const [recentlyViewedSlugs, setRecentlyViewedSlugs] = useState([]);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [currentPcBuild, setCurrentPcBuild] = useState(DEFAULT_PC_BUILD);
  const [savedPcBuilds, setSavedPcBuilds] = useState([]);
  const [buyNowSession, setBuyNowSession] = useState(null);
  const [demoOrders, setDemoOrders] = useState([]);
  const [demoSession, setDemoSession] = useState(null);
  const [accountAddresses, setAccountAddresses] = useState([]);
  const [accountNotifications, setAccountNotifications] = useState([]);
  const [accountSupportTickets, setAccountSupportTickets] = useState([]);
  const [accountBusinessEnquiries, setAccountBusinessEnquiries] = useState([]);
  const [accountRefunds, setAccountRefunds] = useState([]);
  const [accountPreferences, setAccountPreferences] = useState(createDefaultPreferences);

  const hydratedRef = useRef(false);
  const acctHydratedForRef = useRef(null);
  const undoTimerRef = useRef(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimer = useRef(null);

  // Single hydration pass across all versioned non-sensitive local keys
  useEffect(() => {
    const savedCart = readVersionedStorage(STORAGE_KEYS.cart, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedCart) setCartItems(normalizeCartList(savedCart));

    const savedLater = readVersionedStorage(STORAGE_KEYS.savedForLater, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedLater) setSavedForLaterItems(normalizeCartList(savedLater));

    const savedWishlist = readVersionedStorage(STORAGE_KEYS.wishlist, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedWishlist) setWishlistIds(dedupeIds(savedWishlist));

    const savedCompare = readVersionedStorage(STORAGE_KEYS.compare, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedCompare) setCompareItems(normalizeCompareList(savedCompare));

    const savedSearches = readVersionedStorage(STORAGE_KEYS.recentSearches, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedSearches) setRecentSearches(savedSearches.slice(0, 6));

    const savedViewed = readVersionedStorage(STORAGE_KEYS.recentlyViewed, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedViewed) setRecentlyViewedSlugs(dedupeIds(savedViewed).slice(0, 8));

    const savedVariants = readVersionedStorage(STORAGE_KEYS.selectedVariants, {
      fallback: null,
      validate: (v) => v && typeof v === "object" && !Array.isArray(v),
    });
    if (savedVariants) setSelectedVariants(savedVariants);

    const savedBuild = readVersionedStorage(STORAGE_KEYS.currentBuild, {
      fallback: null,
      validate: (v) => v && typeof v === "object" && !Array.isArray(v),
    });
    if (savedBuild) {
      setCurrentPcBuild({
        ...DEFAULT_PC_BUILD,
        ...savedBuild,
        slots:
          savedBuild.slots && typeof savedBuild.slots === "object"
            ? savedBuild.slots
            : {},
      });
    }

    const savedList = readVersionedStorage(STORAGE_KEYS.savedBuilds, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedList) setSavedPcBuilds(savedList);

    const savedBuyNow = readVersionedStorage(STORAGE_KEYS.buyNow, {
      fallback: null,
      validate: (v) => v && typeof v === "object" && Array.isArray(v.items),
    });
    if (savedBuyNow) setBuyNowSession(savedBuyNow);

    const savedOrders = readVersionedStorage(STORAGE_KEYS.demoOrders, {
      fallback: null,
      validate: Array.isArray,
    });
    if (savedOrders) setDemoOrders(savedOrders);

    const savedSession = readVersionedStorage(STORAGE_KEYS.demoSession, {
      fallback: null,
      validate: (v) => v && typeof v === "object" && Boolean(v.accountId),
    });
    if (savedSession && !isDemoSessionExpired(savedSession)) {
      setDemoSession(savedSession);
    } else if (savedSession) {
      removeStorageKey(STORAGE_KEYS.demoSession);
    }

    hydratedRef.current = true;
  }, []);

  // Load strictly account-scoped slices whenever demoSession.accountId changes
  useEffect(() => {
    const acctId = demoSession?.accountId || null;
    if (!acctId) {
      acctHydratedForRef.current = null;
      setAccountAddresses([]);
      setAccountNotifications([]);
      setAccountSupportTickets([]);
      setAccountBusinessEnquiries([]);
      setAccountRefunds([]);
      setAccountPreferences(createDefaultPreferences());
      return;
    }
    setAccountAddresses(
      readVersionedStorage(getAccountStorageKey(acctId, "addresses"), { fallback: [], validate: Array.isArray })
    );
    setAccountNotifications(
      readVersionedStorage(getAccountStorageKey(acctId, "notifications"), { fallback: [], validate: Array.isArray })
    );
    setAccountSupportTickets(
      readVersionedStorage(getAccountStorageKey(acctId, "support"), { fallback: [], validate: Array.isArray })
    );
    setAccountBusinessEnquiries(
      readVersionedStorage(getAccountStorageKey(acctId, "enquiries"), { fallback: [], validate: Array.isArray })
    );
    setAccountRefunds(
      readVersionedStorage(getAccountStorageKey(acctId, "refunds"), { fallback: [], validate: Array.isArray })
    );
    setAccountPreferences(
      readVersionedStorage(getAccountStorageKey(acctId, "preferences"), {
        fallback: createDefaultPreferences(),
        validate: (v) => v && typeof v === "object" && !Array.isArray(v),
      })
    );
    acctHydratedForRef.current = acctId;
  }, [demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "addresses"), accountAddresses);
  }, [accountAddresses, demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "notifications"), accountNotifications);
  }, [accountNotifications, demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "support"), accountSupportTickets);
  }, [accountSupportTickets, demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "enquiries"), accountBusinessEnquiries);
  }, [accountBusinessEnquiries, demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "refunds"), accountRefunds);
  }, [accountRefunds, demoSession?.accountId]);

  useEffect(() => {
    const acctId = demoSession?.accountId;
    if (!acctId || acctHydratedForRef.current !== acctId) return;
    writeVersionedStorage(getAccountStorageKey(acctId, "preferences"), accountPreferences);
  }, [accountPreferences, demoSession?.accountId]);

  // Persist updates safely after hydration completes
  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.cart, cartItems);
  }, [cartItems]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.savedForLater, savedForLaterItems);
  }, [savedForLaterItems]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.wishlist, wishlistIds);
  }, [wishlistIds]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.compare, compareItems);
  }, [compareItems]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.selectedVariants, selectedVariants);
  }, [selectedVariants]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.currentBuild, currentPcBuild);
  }, [currentPcBuild]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.savedBuilds, savedPcBuilds);
  }, [savedPcBuilds]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (buyNowSession) {
      writeVersionedStorage(STORAGE_KEYS.buyNow, buyNowSession);
    } else {
      removeStorageKey(STORAGE_KEYS.buyNow);
    }
  }, [buyNowSession]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    writeVersionedStorage(STORAGE_KEYS.demoOrders, demoOrders);
  }, [demoOrders]);

  // Prevent background scroll when overlays are open
  useEffect(() => {
    const anyOpen = isCartOpen || isWishlistOpen || Boolean(quickViewProduct);
    if (!anyOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isCartOpen, isWishlistOpen, quickViewProduct]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setQuickViewProduct(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const addRecentSearch = useCallback((term) => {
    const clean = String(term || "").trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const stored = readVersionedStorage(STORAGE_KEYS.recentSearches, {
        fallback: prev,
        validate: Array.isArray,
      });
      const base = Array.isArray(stored) ? stored : prev;
      const next = [
        clean,
        ...base.filter((t) => String(t).toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 6);
      writeVersionedStorage(STORAGE_KEYS.recentSearches, next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    removeStorageKey(STORAGE_KEYS.recentSearches);
  }, []);

  const recordRecentlyViewed = useCallback((slug) => {
    if (!slug) return;
    setRecentlyViewedSlugs((prev) => {
      const stored = readVersionedStorage(STORAGE_KEYS.recentlyViewed, {
        fallback: prev,
        validate: Array.isArray,
      });
      const base = Array.isArray(stored) ? stored : prev;
      const next = [slug, ...base.filter((s) => s !== slug)].slice(0, 8);
      writeVersionedStorage(STORAGE_KEYS.recentlyViewed, next);
      return next;
    });
  }, []);

  const setProductVariant = useCallback((productId, variantLabel) => {
    if (!productId) return;
    setSelectedVariants((prev) => ({ ...prev, [productId]: variantLabel }));
  }, []);

  // Cart actions powered by shared lib/cartMath.js
  const addToCart = useCallback(
    (item, qty = 1) => {
      if (item?.isTestFixture || item?.buildMeta?.fixtureMode) {
        showToast("Technical test fixtures cannot enter the commercial cart");
        return false;
      }
      const name = item.name || item.title || "item";
      let added = true;
      setCartItems((prev) => {
        const next = upsertCartItem(prev, item, qty);
        if (item.isBuildBundle && next === prev) {
          added = false;
        }
        return next;
      });
      showToast(added ? `Added ${name}` : `${name} is already in your cart`);
      return added;
    },
    [showToast]
  );

  const updateCartQty = useCallback((keyOrId, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          (item.cartKey || item.id) === keyOrId
            ? { ...item, quantity: (Number(item.quantity) || 0) + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback(
    (keyOrId) => {
      setCartItems((prev) => {
        const target = prev.find((it) => (it.cartKey || it.id) === keyOrId);
        if (target) {
          setLastRemovedCartItem(target);
          if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
          undoTimerRef.current = setTimeout(() => setLastRemovedCartItem(null), 8000);
          showToast(`Removed ${target.name} — click Undo to restore`);
        }
        return prev.filter((item) => (item.cartKey || item.id) !== keyOrId);
      });
    },
    [showToast]
  );

  const undoRemoveFromCart = useCallback(() => {
    if (!lastRemovedCartItem) return;
    const item = lastRemovedCartItem;
    setCartItems((prev) => upsertCartItem(prev, item, item.quantity || 1));
    setLastRemovedCartItem(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    showToast(`Restored ${item.name}`);
  }, [lastRemovedCartItem, showToast]);

  const toggleCartItemSelected = useCallback((keyOrId) => {
    setCartItems((prev) =>
      prev.map((item) =>
        (item.cartKey || item.id) === keyOrId
          ? { ...item, selected: item.selected === false }
          : item
      )
    );
  }, []);

  const toggleAllCartSelected = useCallback((selectedBool) => {
    setCartItems((prev) => prev.map((item) => ({ ...item, selected: Boolean(selectedBool) })));
  }, []);

  const saveCartItemForLater = useCallback(
    (keyOrId) => {
      setCartItems((prev) => {
        const target = prev.find((it) => (it.cartKey || it.id) === keyOrId);
        if (!target) return prev;
        setSavedForLaterItems((saved) => {
          const exists = saved.some((s) => (s.cartKey || s.id) === keyOrId);
          return exists ? saved : [target, ...saved];
        });
        showToast(`Saved ${target.name} for later`);
        return prev.filter((it) => (it.cartKey || it.id) !== keyOrId);
      });
    },
    [showToast]
  );

  const restoreSavedForLater = useCallback(
    (keyOrId) => {
      setSavedForLaterItems((prev) => {
        const target = prev.find((it) => (it.cartKey || it.id) === keyOrId);
        if (!target) return prev;
        setCartItems((cart) => upsertCartItem(cart, target, target.quantity || 1));
        showToast(`Moved ${target.name} back to cart`);
        return prev.filter((it) => (it.cartKey || it.id) !== keyOrId);
      });
    },
    [showToast]
  );

  const removeSavedForLater = useCallback(
    (keyOrId) => {
      setSavedForLaterItems((prev) => prev.filter((it) => (it.cartKey || it.id) !== keyOrId));
      showToast("Removed saved item");
    },
    [showToast]
  );

  const removeCheckedOutItems = useCallback((checkedKeys = []) => {
    const keySet = new Set(checkedKeys);
    setCartItems((prev) => prev.filter((it) => !keySet.has(it.cartKey || it.id)));
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
    showToast("Cart cleared");
  }, [showToast]);

  // Buy Now isolated checkout session (never modifies cartItems)
  const startBuyNowSession = useCallback((product, variant, qty = 1) => {
    if (!product || product.isTestFixture) return null;
    const variantLabel = variant?.label || null;
    const price = variant?.price ?? product.price;
    const item = {
      id: buildCartItemKey(product.id || product.slug, variantLabel),
      cartKey: buildCartItemKey(product.id || product.slug, variantLabel),
      productId: product.id || product.slug,
      slug: product.slug || product.id,
      name: product.title || product.name,
      variantLabel,
      condition: product.condition || null,
      categorySlug: product.categorySlug || null,
      subcategorySlug: product.subcategorySlug || null,
      price,
      mrp: variant?.mrp ?? product.mrp ?? null,
      quantity: Math.max(1, Number(qty) || 1),
      selected: true,
      image: product.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
      isBuildBundle: false,
    };
    const session = {
      sessionId: `buynow-${item.cartKey}`,
      returnHref: `/products/${item.slug}`,
      items: [item],
      createdAt: new Date().toISOString(),
    };
    setBuyNowSession(session);
    writeVersionedStorage(STORAGE_KEYS.buyNow, session);
    return session;
  }, []);

  const clearBuyNowSession = useCallback(() => {
    setBuyNowSession(null);
    removeStorageKey(STORAGE_KEYS.buyNow);
  }, []);

  // Wishlist actions (deduplicated)
  const toggleWishlist = useCallback(
    (id, label = "item") => {
      if (!id) return;
      setWishlistIds((prev) => {
        const exists = prev.includes(id);
        if (exists) {
          showToast(`Removed ${label} from Wishlist`);
          return prev.filter((item) => item !== id);
        }
        showToast(`Saved ${label} to Wishlist`);
        return dedupeIds([...prev, id]);
      });
    },
    [showToast]
  );

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
    showToast("Wishlist cleared");
  }, [showToast]);

  // Compare actions (max 4, deduplicated)
  const addToCompare = useCallback(
    (product) => {
      const id = product.id || product.slug || product.title;
      setCompareItems((prev) => {
        if (prev.some((p) => p.id === id)) {
          setIsCompareOpen(true);
          showToast(`${product.title || product.name} is already in Compare`);
          return prev;
        }
        if (prev.length >= MAX_COMPARE_ITEMS) {
          setIsCompareOpen(true);
          showToast(`Compare limit (${MAX_COMPARE_ITEMS}) reached — replace or remove an item`);
          return prev;
        }
        const next = normalizeCompareList([
          ...prev,
          {
            id,
            slug: product.slug || id,
            name: product.title || product.name,
            image: product.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
            price: product.price,
            specs: product.specs || "",
            categorySlug: product.categorySlug || null,
          },
        ]);
        setIsCompareOpen(true);
        showToast(`Added ${product.title || product.name} to Compare`);
        return next;
      });
    },
    [showToast]
  );

  const removeFromCompare = useCallback(
    (id) => {
      setCompareItems((prev) => prev.filter((p) => p.id !== id && p.slug !== id));
      showToast("Removed from Compare");
    },
    [showToast]
  );

  const replaceCompareItem = useCallback(
    (oldId, newProduct) => {
      if (!newProduct) return;
      const newId = newProduct.id || newProduct.slug;
      setCompareItems((prev) => {
        if (prev.some((p) => p.id === newId && p.id !== oldId)) {
          showToast(`${newProduct.title} is already in Compare`);
          return prev;
        }
        return normalizeCompareList(
          prev.map((item) =>
            item.id === oldId || item.slug === oldId
              ? {
                  id: newId,
                  slug: newProduct.slug || newId,
                  name: newProduct.title || newProduct.name,
                  image: newProduct.image || "/images/stitch/stitch-02-dfaa9f5d85d0.jpg",
                  price: newProduct.price,
                  specs: newProduct.specs || "",
                  categorySlug: newProduct.categorySlug || null,
                }
              : item
          )
        );
      });
      showToast(`Replaced with ${newProduct.title}`);
    },
    [showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    setIsCompareOpen(false);
    showToast("Comparison cleared");
  }, [showToast]);

  // PC Builder actions
  const updatePcBuildMeta = useCallback((patch) => {
    setCurrentPcBuild((prev) => ({ ...prev, ...patch }));
  }, []);

  const setPcBuildSlot = useCallback((slotKey, component) => {
    setCurrentPcBuild((prev) => {
      const nextSlots = { ...(prev.slots || {}) };
      if (!component) {
        delete nextSlots[slotKey];
      } else {
        nextSlots[slotKey] = component;
      }
      return { ...prev, slots: nextSlots };
    });
  }, []);

  const resetPcBuild = useCallback(() => {
    setCurrentPcBuild(DEFAULT_PC_BUILD);
    showToast("PC build reset");
  }, [showToast]);

  const savePcBuild = useCallback(
    (nameOverride = null) => {
      const record = createSavedBuildRecord({
        name: nameOverride || currentPcBuild.name || "My Custom PC Build",
        mode: currentPcBuild.mode,
        budget: currentPcBuild.budget,
        slots: currentPcBuild.slots,
      });
      setSavedPcBuilds((prev) => [record, ...prev]);
      showToast(`Saved build "${record.name}"`);
      return record;
    },
    [currentPcBuild, showToast]
  );

  const renamePcBuildAction = useCallback(
    (id, newName) => {
      setSavedPcBuilds((prev) => renameSavedBuild(prev, id, newName));
      showToast("Build renamed");
    },
    [showToast]
  );

  const duplicatePcBuildAction = useCallback(
    (id) => {
      setSavedPcBuilds((prev) => duplicateSavedBuild(prev, id));
      showToast("Build duplicated");
    },
    [showToast]
  );

  const deletePcBuildAction = useCallback(
    (id) => {
      setSavedPcBuilds((prev) => deleteSavedBuild(prev, id));
      showToast("Saved build deleted");
    },
    [showToast]
  );

  const loadPcBuild = useCallback(
    (buildRecord) => {
      if (!buildRecord) return;
      setCurrentPcBuild({
        name: buildRecord.name || "Loaded Build",
        mode: buildRecord.mode || "custom",
        budget: Number(buildRecord.budget) || 100000,
        slots: { ...(buildRecord.slots || {}) },
        fixtureMode: Object.values(buildRecord.slots || {}).some((s) => s?.isTestFixture),
      });
      showToast(`Loaded "${buildRecord.name}"`);
    },
    [showToast]
  );

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewedSlugs([]);
    removeStorageKey(STORAGE_KEYS.recentlyViewed);
    showToast("Viewing history cleared");
  }, [showToast]);

  // Demo Auth Actions (Synthetic Only — NOT production security)
  const demoLogin = useCallback(
    (accountId) => {
      const session = createDemoSession(accountId);
      setDemoSession(session);
      writeVersionedStorage(STORAGE_KEYS.demoSession, session);
      showToast(`Signed in to ${session.profile.displayName}`);
      return session;
    },
    [showToast]
  );

  const demoLogout = useCallback(() => {
    setDemoSession(null);
    removeStorageKey(STORAGE_KEYS.demoSession);
    acctHydratedForRef.current = null;
    setAccountAddresses([]);
    setAccountNotifications([]);
    setAccountSupportTickets([]);
    setAccountBusinessEnquiries([]);
    setAccountRefunds([]);
    setAccountPreferences(createDefaultPreferences());
    showToast("Signed out of demo account");
  }, [showToast]);

  const updateDemoProfile = useCallback(
    (patch) => {
      setDemoSession((prev) => {
        if (!prev) return prev;
        // Never allow client UI to self-verify email or mobile
        const safePatch = {
          displayName: patch.displayName ?? prev.profile.displayName,
          preferredLanguage: patch.preferredLanguage ?? prev.profile.preferredLanguage,
          email: patch.email ?? prev.profile.email,
          mobile: patch.mobile ?? prev.profile.mobile,
        };
        const next = { ...prev, profile: { ...prev.profile, ...safePatch } };
        writeVersionedStorage(STORAGE_KEYS.demoSession, next);
        return next;
      });
      showToast("Demo profile updated (session preview)");
    },
    [showToast]
  );

  const addAccountNotification = useCallback((note) => {
    if (!demoSession?.accountId) return;
    setAccountNotifications((prev) => [
      {
        id: `NOTE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5)}`,
        category: note.category || "orders",
        title: note.title || "Account update",
        message: note.message || "",
        read: false,
        createdAt: new Date().toISOString(),
        href: note.href || null,
      },
      ...prev,
    ]);
  }, [demoSession?.accountId]);

  const markNotificationRead = useCallback((id) => {
    setAccountNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setAccountNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast("All notifications marked read");
  }, [showToast]);

  const clearNotifications = useCallback(() => {
    setAccountNotifications([]);
    showToast("Notifications cleared");
  }, [showToast]);

  const saveAccountAddress = useCallback(
    (addr) => {
      setAccountAddresses((prev) => {
        const exists = prev.some((a) => a.id === addr.id);
        let next = exists
          ? prev.map((a) => (a.id === addr.id ? { ...a, ...addr } : a))
          : [
              ...prev,
              {
                ...addr,
                id: addr.id || `addr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                isDefaultDelivery: prev.length === 0 || Boolean(addr.isDefaultDelivery),
                isDefaultBilling: prev.length === 0 || Boolean(addr.isDefaultBilling),
              },
            ];
        if (addr.isDefaultDelivery) {
          next = applyDefaultAddress(next, addr.id || next[next.length - 1].id, "isDefaultDelivery");
        }
        if (addr.isDefaultBilling) {
          next = applyDefaultAddress(next, addr.id || next[next.length - 1].id, "isDefaultBilling");
        }
        return next;
      });
      showToast("Synthetic address saved (local demo)");
    },
    [showToast]
  );

  const deleteAccountAddress = useCallback(
    (id) => {
      setAccountAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast("Address removed");
    },
    [showToast]
  );

  const setDefaultAccountAddress = useCallback((id, field) => {
    setAccountAddresses((prev) => applyDefaultAddress(prev, id, field));
  }, []);

  const createSupportTicket = useCallback(
    (ticket) => {
      const record = {
        id: `TKT-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        status: "Preview recorded locally (not submitted)",
        ...ticket,
      };
      setAccountSupportTickets((prev) => [record, ...prev]);
      addAccountNotification({
        category: "support",
        title: `Support preview ${record.id}`,
        message: `Local draft recorded under "${ticket.category}".`,
        href: "/account/support",
      });
      showToast("Support preview recorded locally");
      return record;
    },
    [addAccountNotification, showToast]
  );

  const recordBusinessEnquiry = useCallback(
    (enquiry) => {
      const record = {
        id: `B2B-DEMO-${Date.now().toString(36).toUpperCase().slice(-5)}`,
        createdAt: new Date().toISOString(),
        status: "Preview recorded locally (not sent)",
        ...enquiry,
      };
      setAccountBusinessEnquiries((prev) => [record, ...prev]);
      showToast("Business enquiry validated locally");
      return record;
    },
    [showToast]
  );

  const updateAccountPreferences = useCallback(
    (patch) => {
      setAccountPreferences((prev) => ({ ...prev, ...patch }));
      showToast("Preferences updated (demo)");
    },
    [showToast]
  );

  // Demo order creation with duplicate submission protection & account ownership tag
  const createDemoOrder = useCallback(
    (payload) => {
      const existingByKey = payload?.idempotencyKey
        ? demoOrders.find((o) => o.idempotencyKey === payload.idempotencyKey)
        : null;
      if (existingByKey) return existingByKey;

      const reference = generateDemoOrderReference(demoOrders.map((o) => o.reference));
      const order = {
        ...buildDemoOrderSnapshot({ ...payload, reference }),
        ownerAccountId: demoSession?.accountId || "guest",
      };
      setDemoOrders((prev) => {
        if (payload?.idempotencyKey && prev.some((o) => o.idempotencyKey === payload.idempotencyKey)) {
          return prev;
        }
        const next = [order, ...prev].slice(0, 20);
        writeVersionedStorage(STORAGE_KEYS.demoOrders, next);
        return next;
      });
      addAccountNotification({
        category: "orders",
        title: `Demo order ${reference} recorded`,
        message: "Preview only — no payment collected and no shipment created.",
        href: `/account/orders/${reference}`,
      });
      return order;
    },
    [demoOrders, demoSession?.accountId, addAccountNotification]
  );

  const findDemoOrderByRef = useCallback(
    (ref) => {
      const clean = String(ref || "").trim().toUpperCase();
      if (!clean) return null;
      const inState = demoOrders.find((o) => o.reference.toUpperCase() === clean);
      if (inState) return inState;
      const stored = readVersionedStorage(STORAGE_KEYS.demoOrders, {
        fallback: [],
        validate: Array.isArray,
      });
      return stored.find((o) => String(o?.reference || "").toUpperCase() === clean) || null;
    },
    [demoOrders]
  );

  const submitDemoOrderRequest = useCallback(
    (reference, requestPayload) => {
      setDemoOrders((prev) =>
        prev.map((o) =>
          o.reference === reference
            ? {
                ...o,
                requests: [
                  {
                    id: `REQ-${Date.now().toString(36).toUpperCase()}`,
                    createdAt: new Date().toISOString(),
                    status: "Preview recorded locally (not submitted to backend)",
                    ...requestPayload,
                  },
                  ...(o.requests || []),
                ],
              }
            : o
        )
      );
      showToast("Demo request recorded locally — no backend action taken");
    },
    [showToast]
  );

  const cartSummary = useMemo(() => calculateCartSummary(cartItems), [cartItems]);
  const selectedCartItems = useMemo(() => getSelectedCartItems(cartItems), [cartItems]);
  const selectedCartSummary = useMemo(
    () => calculateCartSummary(selectedCartItems),
    [selectedCartItems]
  );

  const unreadNotificationCount = useMemo(
    () => countUnreadNotifications(accountNotifications),
    [accountNotifications]
  );

  const value = useMemo(
    () => ({
      cartItems,
      cartSummary,
      selectedCartItems,
      selectedCartSummary,
      savedForLaterItems,
      lastRemovedCartItem,
      cartCount: cartSummary.itemCount,
      cartTotal: cartSummary.subtotal,
      wishlistIds,
      wishlistCount: wishlistIds.length,
      compareItems,
      compareCount: compareItems.length,
      recentSearches,
      recentlyViewedSlugs,
      selectedVariants,
      currentPcBuild,
      savedPcBuilds,
      buyNowSession,
      demoOrders,
      demoSession,
      accountAddresses,
      accountNotifications,
      unreadNotificationCount,
      accountSupportTickets,
      accountBusinessEnquiries,
      accountRefunds,
      accountPreferences,
      isCartOpen,
      setIsCartOpen,
      isCompareOpen,
      setIsCompareOpen,
      isWishlistOpen,
      setIsWishlistOpen,
      quickViewProduct,
      setQuickViewProduct,
      toastMessage,
      showToast,
      addRecentSearch,
      clearRecentSearches,
      recordRecentlyViewed,
      clearRecentlyViewed,
      setProductVariant,
      addToCart,
      updateCartQty,
      removeFromCart,
      undoRemoveFromCart,
      toggleCartItemSelected,
      toggleAllCartSelected,
      saveCartItemForLater,
      restoreSavedForLater,
      removeSavedForLater,
      removeCheckedOutItems,
      clearCart,
      startBuyNowSession,
      clearBuyNowSession,
      toggleWishlist,
      clearWishlist,
      addToCompare,
      removeFromCompare,
      replaceCompareItem,
      clearCompare,
      updatePcBuildMeta,
      setPcBuildSlot,
      resetPcBuild,
      savePcBuild,
      renamePcBuild: renamePcBuildAction,
      duplicatePcBuild: duplicatePcBuildAction,
      deletePcBuild: deletePcBuildAction,
      loadPcBuild,
      createDemoOrder,
      findDemoOrderByRef,
      submitDemoOrderRequest,
      demoLogin,
      demoLogout,
      updateDemoProfile,
      addAccountNotification,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      saveAccountAddress,
      deleteAccountAddress,
      setDefaultAccountAddress,
      createSupportTicket,
      recordBusinessEnquiry,
      updateAccountPreferences,
    }),
    [
      cartItems,
      cartSummary,
      selectedCartItems,
      selectedCartSummary,
      savedForLaterItems,
      lastRemovedCartItem,
      wishlistIds,
      compareItems,
      recentSearches,
      recentlyViewedSlugs,
      selectedVariants,
      currentPcBuild,
      savedPcBuilds,
      buyNowSession,
      demoOrders,
      demoSession,
      accountAddresses,
      accountNotifications,
      unreadNotificationCount,
      accountSupportTickets,
      accountBusinessEnquiries,
      accountRefunds,
      accountPreferences,
      isCartOpen,
      isCompareOpen,
      isWishlistOpen,
      quickViewProduct,
      toastMessage,
      showToast,
      addRecentSearch,
      clearRecentSearches,
      recordRecentlyViewed,
      clearRecentlyViewed,
      setProductVariant,
      addToCart,
      updateCartQty,
      removeFromCart,
      undoRemoveFromCart,
      toggleCartItemSelected,
      toggleAllCartSelected,
      saveCartItemForLater,
      restoreSavedForLater,
      removeSavedForLater,
      removeCheckedOutItems,
      clearCart,
      startBuyNowSession,
      clearBuyNowSession,
      toggleWishlist,
      clearWishlist,
      addToCompare,
      removeFromCompare,
      replaceCompareItem,
      clearCompare,
      updatePcBuildMeta,
      setPcBuildSlot,
      resetPcBuild,
      savePcBuild,
      renamePcBuildAction,
      duplicatePcBuildAction,
      deletePcBuildAction,
      loadPcBuild,
      createDemoOrder,
      findDemoOrderByRef,
      submitDemoOrderRequest,
      demoLogin,
      demoLogout,
      updateDemoProfile,
      addAccountNotification,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      saveAccountAddress,
      deleteAccountAddress,
      setDefaultAccountAddress,
      createSupportTicket,
      recordBusinessEnquiry,
      updateAccountPreferences,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
