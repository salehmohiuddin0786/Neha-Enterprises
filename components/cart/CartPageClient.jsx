"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Minus,
  Trash2,
  Heart,
  ShoppingBag,
  Tag,
  Undo2,
  Bookmark,
  RotateCcw,
  Cpu,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useStore } from "@/hooks/useStore";
import { calculateLineSubtotal } from "@/lib/cartMath";
import { formatINR } from "@/lib/format";

export function CartPageClient() {
  const router = useRouter();
  const {
    cartItems,
    cartSummary,
    selectedCartItems,
    selectedCartSummary,
    savedForLaterItems,
    lastRemovedCartItem,
    updateCartQty,
    removeFromCart,
    undoRemoveFromCart,
    toggleCartItemSelected,
    toggleAllCartSelected,
    saveCartItemForLater,
    restoreSavedForLater,
    removeSavedForLater,
    toggleWishlist,
    clearCart,
    clearBuyNowSession,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState(null);
  const [expandedBuilds, setExpandedBuilds] = useState({});

  const allSelected =
    cartItems.length > 0 && selectedCartItems.length === cartItems.length;

  const handleCouponPreview = (e) => {
    e.preventDefault();
    const code = couponInput.trim();
    if (!code) return;
    setCouponMsg(
      `No live coupon codes are active in Phase 1D. "${code.toUpperCase()}" was not applied.`
    );
    showToast("Promotion engine ready — no live coupons configured");
  };

  const handleProceedToCheckout = () => {
    if (selectedCartItems.length === 0) {
      showToast("Select at least one item to proceed to checkout");
      return;
    }
    clearBuyNowSession();
    router.push("/checkout");
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Shopping Cart</span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
            <ShoppingBag className="w-3.5 h-3.5" />
            {cartSummary.itemCount} TOTAL · {selectedCartSummary.itemCount} SELECTED
          </span>
          <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mt-2">
            Shopping Cart
          </h1>
          <p className="font-body text-body-md text-muted-text mt-1">
            Select specific items to check out while keeping unselected items saved here. All prices are demonstration data (*).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/shop"
            className="px-4 py-2 rounded-full border border-outline-variant font-label text-label-sm hover:border-deep-charcoal"
          >
            Continue Shopping
          </Link>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-4 py-2 rounded-full border border-error text-error font-label text-label-sm hover:bg-error hover:text-on-error transition-colors"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {/* Undo Removal Banner */}
      {lastRemovedCartItem && (
        <div
          role="status"
          className="mb-5 rounded-xl bg-deep-charcoal text-on-deep-charcoal px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <span className="font-body text-body-sm">
            Removed <strong>{lastRemovedCartItem.name}</strong> from your cart.
          </span>
          <button
            type="button"
            onClick={undoRemoveFromCart}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo Remove
          </button>
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="rounded-xl bg-warm-cream border border-outline-variant p-12 text-center">
          <ShoppingBag className="w-10 h-10 mx-auto text-muted-text mb-3" />
          <h2 className="font-headline text-headline-md text-on-warm-cream">
            Your shopping cart is empty
          </h2>
          <p className="font-body text-body-md text-on-warm-cream/85 mt-1.5">
            Add demo electronics or a compatible PC build configuration to preview order totals.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-5">
            <Link
              href="/shop"
              className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-md"
            >
              Explore Products
            </Link>
            <Link
              href="/build-pc"
              className="px-6 py-3 rounded-full bg-tertiary text-on-tertiary font-label text-label-md"
            >
              Build a PC
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Select All Control */}
            <div className="rounded-xl bg-surface-container border border-outline-variant px-4 py-3 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2.5 cursor-pointer font-label text-label-md">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => toggleAllCartSelected(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                <span>
                  Select all ({selectedCartItems.length} of {cartItems.length} selected)
                </span>
              </label>
              <button
                type="button"
                onClick={() => toggleAllCartSelected(false)}
                className="font-label text-label-sm text-muted-text hover:text-on-surface"
              >
                Deselect all
              </button>
            </div>

            {cartItems.map((item) => {
              const key = item.cartKey || item.id;
              const isSelected = item.selected !== false;
              const lineTotal = calculateLineSubtotal(item);
              const isBuild = Boolean(item.isBuildBundle);
              const expanded = Boolean(expandedBuilds[key]);

              return (
                <div
                  key={key}
                  data-testid={`cart-item-${key}`}
                  className={`rounded-xl bg-surface border p-4 sm:p-5 flex flex-col gap-3 transition-colors ${
                    isSelected ? "border-deep-charcoal/40" : "border-outline-variant opacity-80"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleCartItemSelected(key)}
                        aria-label={`Select ${item.name} for checkout`}
                        className="mt-1.5 rounded text-primary focus:ring-primary shrink-0"
                      />
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-20 h-20 rounded-DEFAULT object-cover shrink-0 bg-surface-container"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isBuild && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
                              <Cpu className="w-3 h-3" />
                              Custom PC Build
                            </span>
                          )}
                          {item.condition && (
                            <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-muted-text font-label text-label-sm">
                              {item.condition}
                            </span>
                          )}
                        </div>
                        <p className="font-headline text-headline-sm text-on-surface mt-1">
                          {item.name}
                        </p>
                        {item.variantLabel && (
                          <p className="font-label text-label-sm text-muted-text mt-0.5">
                            Variant: {item.variantLabel}
                          </p>
                        )}
                        <p className="font-mono text-mono-sm text-muted-text tabular-nums mt-1">
                          Unit: {formatINR(item.price)}
                        </p>
                        {isBuild && (
                          <div className="flex flex-wrap items-center gap-3 mt-1.5 font-label text-label-sm">
                            <Link href="/build-pc" className="text-primary underline">
                              Edit Build
                            </Link>
                            {item.buildMeta?.parts?.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBuilds((p) => ({ ...p, [key]: !expanded }))
                                }
                                className="inline-flex items-center gap-0.5 text-muted-text hover:text-on-surface"
                              >
                                <span>{expanded ? "Hide" : "Show"} components</span>
                                {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="flex items-center gap-2 rounded-full border border-outline-variant px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQty(key, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface-container-high"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono text-mono-md w-6 text-center tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(key, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-surface-container-high"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[92px]">
                        <p className="font-mono text-headline-sm text-on-surface tabular-nums">
                          {formatINR(lineTotal)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveCartItemForLater(key)}
                          aria-label={`Save ${item.name} for later`}
                          title="Save for later"
                          className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-on-surface"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                        {!isBuild && (
                          <button
                            type="button"
                            onClick={() => {
                              toggleWishlist(item.productId || item.id, item.name);
                              removeFromCart(key);
                            }}
                            aria-label={`Move ${item.name} to wishlist`}
                            title="Move to wishlist"
                            className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-on-surface"
                          >
                            <Heart className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFromCart(key)}
                          aria-label={`Remove ${item.name}`}
                          title="Remove"
                          className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isBuild && expanded && item.buildMeta?.parts?.length > 0 && (
                    <div className="border-t border-outline-variant pt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-muted-text">
                      {item.buildMeta.parts.map((pt) => (
                        <div key={pt.slot} className="flex justify-between gap-2">
                          <span className="font-label text-on-surface">{pt.slot}:</span>
                          <span className="truncate">{pt.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 rounded-xl bg-surface border border-outline-variant p-6 flex flex-col gap-4 lg:sticky lg:top-32">
            <h2 className="font-headline text-headline-md text-on-surface">
              Selected Order Summary
            </h2>

            <form onSubmit={handleCouponPreview} className="flex flex-col gap-2">
              <label htmlFor="coupon-input" className="font-label text-label-sm text-muted-text flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Coupon Code (No Live Codes Active)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="coupon-input"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 rounded-full border border-outline-variant px-3.5 py-2 text-body-sm focus:border-deep-charcoal focus:ring-0"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm shrink-0"
                >
                  Check
                </button>
              </div>
              {couponMsg && (
                <p className="font-body text-xs text-muted-text">{couponMsg}</p>
              )}
            </form>

            <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-body-sm">
              <div className="flex justify-between">
                <span className="text-muted-text">Selected Items ({selectedCartSummary.itemCount})</span>
                <span className="font-mono tabular-nums">{formatINR(selectedCartSummary.subtotal)}</span>
              </div>
              {selectedCartSummary.buildTotalPaise > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-text">Includes Custom PC Build</span>
                  <span className="font-mono tabular-nums">
                    {formatINR(selectedCartSummary.buildTotalPaise / 100)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-text">Estimated Taxes</span>
                <span className="text-muted-text">Pending confirmation</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-text">Delivery Charges</span>
                <span className="text-muted-text">Pending confirmation</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-text">Installation Charges</span>
                <span className="text-muted-text">Pending confirmation</span>
              </div>
              <div className="flex justify-between pt-3 mt-1 border-t border-outline-variant font-headline text-headline-sm">
                <span>Est. Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(selectedCartSummary.estimatedTotal)}</span>
              </div>
            </div>

            <p className="font-body text-xs text-muted-text">
              {selectedCartSummary.chargesStatus} Unselected items stay safely in your cart.
            </p>

            <button
              type="button"
              data-testid="cart-proceed-checkout"
              disabled={selectedCartItems.length === 0}
              onClick={handleProceedToCheckout}
              className="w-full py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              Checkout Selected ({selectedCartItems.length})
            </button>
          </aside>
        </div>
      )}

      {/* Save for Later Shelf */}
      {savedForLaterItems.length > 0 && (
        <section className="mt-10 pt-8 border-t border-outline-variant">
          <h2 className="font-headline text-headline-md text-on-surface mb-4">
            Saved for Later ({savedForLaterItems.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {savedForLaterItems.map((item) => {
              const key = item.cartKey || item.id;
              return (
                <div
                  key={key}
                  className="rounded-xl bg-surface border border-outline-variant p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 rounded-sm object-cover shrink-0 bg-surface-container"
                    />
                    <div className="min-w-0">
                      <p className="font-headline text-label-lg text-on-surface truncate">
                        {item.name}
                      </p>
                      <p className="font-mono text-mono-sm text-muted-text tabular-nums">
                        {formatINR(item.price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => restoreSavedForLater(key)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedForLater(key)}
                      aria-label={`Remove ${item.name} from saved for later`}
                      className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
