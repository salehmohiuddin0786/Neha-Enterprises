"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Official Neha Enterprises brand mark geometry (from app/icon.svg).
 * Inline SVG ensures zero external asset fetch and instant render in loaders.
 */
export function BrandedLogoMark({ size = 56, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="10" fill="#FF5722" />
      <path
        d="M10 25V11L20 25V11"
        stroke="#181818"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26" cy="12" r="2.5" fill="#181818" />
    </svg>
  );
}

/**
 * Centralized V3 Branded Loading Screen.
 * - Background: Charcoal #181818
 * - Accents: Electric Orange #FF5722, Lavender #DCD3FF, Lime #D4FF00
 * - Zero fake numerical percentages — uses an honest indeterminate progress track.
 * - Smooth fade-out transition and reduced-motion support.
 */
export function BrandedLoadingScreen({
  message = "Initializing experience...",
  exiting = false,
  fullScreen = true,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`NEHA ENTERPRISES — ${message}`}
      data-testid="branded-loading-screen"
      className={`neha-no-print ${
        fullScreen ? "fixed inset-0 z-[120]" : "min-h-[60vh] w-full rounded-xl"
      } bg-[#181818] text-white flex flex-col items-center justify-center p-6 transition-opacity duration-300 ease-out ${
        exiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="relative flex flex-col items-center max-w-sm w-full text-center">
        {/* Subtle ambient accent glow using approved palette */}
        <div
          aria-hidden="true"
          className="absolute -top-12 w-40 h-40 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{
            background: "radial-gradient(circle, #FF5722 0%, #DCD3FF 55%, transparent 75%)",
          }}
        />

        {/* Animated circular loader wrapping official brand mark */}
        <div className="relative w-24 h-24 flex items-center justify-center neha-logo-reveal">
          <svg
            aria-hidden="true"
            viewBox="0 0 96 96"
            className="absolute inset-0 w-full h-full neha-ring-spin"
          >
            <circle
              cx="48"
              cy="48"
              r="42"
              stroke="rgba(220, 211, 255, 0.16)"
              strokeWidth="3.5"
              fill="none"
            />
            <circle
              cx="48"
              cy="48"
              r="42"
              stroke="#FF5722"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="88 190"
              fill="none"
            />
            <circle
              cx="48"
              cy="48"
              r="34"
              stroke="#D4FF00"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="24 190"
              opacity="0.85"
              fill="none"
            />
          </svg>
          <BrandedLogoMark size={48} className="relative shadow-lg" />
        </div>

        {/* Official Brand Wordmark & Tagline */}
        <h2 className="mt-6 font-display text-2xl sm:text-3xl tracking-tight text-white">
          NEHA ENTERPRISES
        </h2>
        <p className="mt-1.5 font-body text-xs sm:text-sm tracking-wide text-[#DCD3FF]">
          Everything Tech. Anything Possible.
        </p>

        {/* Minimal indeterminate progress bar (no fake %) */}
        <div
          aria-hidden="true"
          className="mt-6 w-48 sm:w-56 h-1 rounded-full bg-white/10 overflow-hidden"
        >
          <div
            className="h-full w-1/3 rounded-full neha-indeterminate-bar"
            style={{
              background: "linear-gradient(90deg, #FF5722 0%, #DCD3FF 55%, #D4FF00 100%)",
            }}
          />
        </div>

        <p className="mt-3 font-mono text-[11px] sm:text-xs text-white/65 tracking-wide">
          {message}
        </p>
      </div>
    </div>
  );
}

/**
 * One-time initial storefront splash — zero artificial delays.
 * Skips `/admin/*` (AdminShell owns admin workspace initialization screen).
 * Dismisses immediately on the next animation frame after hydration completes.
 */
export function InitialBrandSplash() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    try {
      if (window.sessionStorage.getItem("neha_v3_boot_seen") === "1") {
        return;
      }
      window.sessionStorage.setItem("neha_v3_boot_seen", "1");
    } catch {
      return;
    }

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    setVisible(true);
    let rafId = null;
    let hideTimer = null;

    rafId = window.requestAnimationFrame(() => {
      setExiting(true);
      hideTimer = window.setTimeout(() => {
        setVisible(false);
      }, 280);
    });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [isAdmin]);

  if (isAdmin || !visible) return null;
  return <BrandedLoadingScreen message="Loading storefront..." exiting={exiting} />;
}

function TopNavBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const safetyTimerRef = useRef(null);
  const lastKeyRef = useRef(`${pathname}?${searchParams?.toString() || ""}`);

  const clearBar = () => {
    setActive(false);
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  // Clear immediately whenever route or query finishes updating
  useEffect(() => {
    const nextKey = `${pathname}?${searchParams?.toString() || ""}`;
    if (nextKey !== lastKeyRef.current) {
      lastKeyRef.current = nextKey;
      clearBar();
    }
  }, [pathname, searchParams]);

  // Start lightweight progress bar on internal link clicks
  useEffect(() => {
    const handleClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = e.target?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      if (anchor.target && anchor.target !== "_self") return;
      try {
        const url = new URL(anchor.href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        const targetKey = `${url.pathname}?${url.searchParams.toString()}`;
        if (targetKey === lastKeyRef.current) return;
        setActive(true);
        if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
        // Safety cap prevents stuck top bar on cancelled/aborted navigation
        safetyTimerRef.current = window.setTimeout(clearBar, 6000);
      } catch {
        // Ignore invalid URLs
      }
    };
    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    };
  }, []);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="top-nav-progress-bar"
      className="neha-no-print fixed top-0 left-0 right-0 h-[3px] z-[110] bg-[#181818]/10 overflow-hidden pointer-events-none"
    >
      <div
        className="h-full w-1/3 neha-indeterminate-bar"
        style={{
          background: "linear-gradient(90deg, #FF5722 0%, #DCD3FF 55%, #D4FF00 100%)",
        }}
      />
    </div>
  );
}

/**
 * Lightweight top progress bar for internal route navigation.
 * Never shows full-screen loaders repeatedly on navigation.
 */
export function TopNavigationProgressBar() {
  return (
    <Suspense fallback={null}>
      <TopNavBarInner />
    </Suspense>
  );
}

/**
 * Accessible inline spinner for buttons, uploads, exports, and inline actions.
 */
export function InlineSpinner({ size = "sm", className = "" }) {
  const dim = size === "md" ? "w-4 h-4 border-2" : size === "lg" ? "w-6 h-6 border-2" : "w-3.5 h-3.5 border-2";
  return (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full border-current border-t-transparent neha-ring-spin shrink-0 ${dim} ${className}`}
    />
  );
}

/**
 * Shared button with built-in loading indicator & duplicate-submit protection.
 */
export function LoadingButton({
  loading = false,
  loadingLabel = null,
  disabled = false,
  type = "button",
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading ? "true" : undefined}
      className={`inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading && <InlineSpinner size="sm" />}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}

/**
 * Consistent error banner with clear message and optional Retry action.
 */
export function LoadErrorState({
  title = "Unable to load data",
  message = "Something went wrong while fetching records. Please try again.",
  onRetry = null,
  retryLabel = "Retry",
}) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-warm-cream border border-error/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />
        <div className="text-body-sm">
          <p className="font-headline text-sm text-on-warm-cream">{title}</p>
          <p className="text-on-warm-cream/85 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-xs shrink-0 hover:bg-primary hover:text-on-primary transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

/* Reusable Skeleton Building Blocks */

export function SkeletonBlock({ className = "h-4 w-full" }) {
  return <div aria-hidden="true" className={`rounded-DEFAULT neha-skeleton ${className}`} />;
}

export function MetricCardSkeleton() {
  return (
    <div className="rounded-xl bg-surface border border-outline-variant p-4 flex flex-col gap-2.5">
      <SkeletonBlock className="h-3 w-24" />
      <SkeletonBlock className="h-7 w-28" />
      <SkeletonBlock className="h-3 w-20" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table records"
      className="rounded-xl bg-surface border border-outline-variant overflow-hidden"
    >
      <div className="bg-surface-container border-b border-outline-variant px-4 py-3 flex gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <SkeletonBlock key={i} className="h-3 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-outline-variant">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5 flex gap-4 items-center">
            {Array.from({ length: columns }).map((_, c) => (
              <SkeletonBlock key={c} className={`h-3.5 ${c === 0 ? "w-24" : "flex-1"}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  const heights = ["h-16", "h-28", "h-20", "h-36", "h-24", "h-32", "h-14"];
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading chart"
      className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-4 w-44" />
        <SkeletonBlock className="h-3 w-20" />
      </div>
      <div className="h-40 flex items-end gap-3 pt-4">
        {heights.map((h, i) => (
          <SkeletonBlock key={i} className={`flex-1 ${h} rounded-t-md rounded-b-none`} />
        ))}
      </div>
    </div>
  );
}

export function ReportSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading financial report" className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-8 w-40 rounded-full" />
        <SkeletonBlock className="h-8 w-36 rounded-full" />
        <SkeletonBlock className="h-8 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Array.from({ length: 4 }).map((_, i) => <MetricCardSkeleton key={i} />)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {Array.from({ length: 3 }).map((_, i) => <MetricCardSkeleton key={i} />)}
      </div>
      <TableSkeleton rows={5} columns={5} />
    </div>
  );
}

export function DashboardSkeleton({ cardCount = 8 }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading dashboard" className="flex flex-col gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Array.from({ length: cardCount }).map((_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <ChartSkeleton />
        </div>
        <div className="lg:col-span-5">
          <TableSkeleton rows={4} columns={3} />
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton({ fields = 6 }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading form"
      className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-4"
    >
      <SkeletonBlock className="h-5 w-52" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <SkeletonBlock className="h-3 w-28" />
            <SkeletonBlock className="h-10 w-full" />
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-10 w-40 rounded-full" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading products"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-3 w-40" />
        <SkeletonBlock className="h-10 w-64 sm:w-80" />
        <SkeletonBlock className="h-4 w-72 sm:w-96" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="rounded-xl bg-surface border border-outline-variant overflow-hidden p-3 flex flex-col gap-3">
            <SkeletonBlock className="aspect-square w-full rounded-lg" />
            <SkeletonBlock className="h-3 w-16" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-2/3" />
            <div className="flex items-center justify-between pt-1">
              <SkeletonBlock className="h-5 w-20" />
              <SkeletonBlock className="h-8 w-8 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StorefrontPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading page"
      className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6"
    >
      <SkeletonBlock className="h-52 sm:h-72 w-full rounded-xl" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl bg-surface border border-outline-variant p-3 flex flex-col gap-2.5">
            <SkeletonBlock className="aspect-square w-full rounded-lg" />
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
