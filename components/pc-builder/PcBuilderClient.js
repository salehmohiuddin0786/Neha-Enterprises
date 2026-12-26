"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Cpu,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Search,
  Trash2,
  Save,
  Copy,
  RotateCcw,
  Share2,
  Printer,
  ShoppingBag,
  FileText,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  ArrowLeftRight,
  X,
} from "lucide-react";
import {
  PC_BUILD_MODES,
  PC_BUDGET_PRESETS,
  PC_COMPONENT_SLOTS,
} from "@/lib/pcBuilderConstants";
import {
  COMPATIBILITY_STATUS,
  calculateBudgetSummary,
  evaluatePcCompatibility,
} from "@/lib/pcCompatibilityEngine";
import { PC_TEST_FIXTURES } from "@/data/pcCompatibilityFixtures";
import { ALL_PRODUCTS } from "@/data/products";
import { useStore } from "@/hooks/useStore";
import { formatINR } from "@/lib/format";

const STATUS_META = {
  [COMPATIBILITY_STATUS.COMPATIBLE]: {
    label: "Compatible",
    className: "bg-tertiary text-on-tertiary border-deep-charcoal/20",
    Icon: CheckCircle2,
  },
  [COMPATIBILITY_STATUS.WARNING]: {
    label: "Warning",
    className: "bg-warm-cream text-on-warm-cream border-primary/50",
    Icon: AlertTriangle,
  },
  [COMPATIBILITY_STATUS.INCOMPATIBLE]: {
    label: "Incompatible",
    className: "bg-error text-on-error border-error",
    Icon: XCircle,
  },
  [COMPATIBILITY_STATUS.UNAVAILABLE]: {
    label: "Information unavailable",
    className: "bg-surface-container-high text-muted-text border-outline-variant",
    Icon: HelpCircle,
  },
};

function getRealCatalogueOptionsForSlot(slot) {
  if (!slot.categorySlug) return [];
  return ALL_PRODUCTS.filter((p) => {
    if (p.categorySlug !== slot.categorySlug) return false;
    if (slot.subcategorySlug && p.subcategorySlug !== slot.subcategorySlug) return false;
    return true;
  });
}

export function PcBuilderClient() {
  const {
    currentPcBuild,
    savedPcBuilds,
    updatePcBuildMeta,
    setPcBuildSlot,
    resetPcBuild,
    savePcBuild,
    renamePcBuild,
    duplicatePcBuild,
    deletePcBuild,
    loadPcBuild,
    addToCart,
    setIsCartOpen,
    showToast,
  } = useStore();

  const [activeSlotKey, setActiveSlotKey] = useState(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [onlyCompatible, setOnlyCompatible] = useState(false);
  const [compareSlotItems, setCompareSlotItems] = useState(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState("");
  const [rulesExpanded, setRulesExpanded] = useState(true);

  const slots = currentPcBuild.slots || {};
  const fixtureMode = Boolean(currentPcBuild.fixtureMode);
  const selectedModeObj =
    PC_BUILD_MODES.find((m) => m.id === currentPcBuild.mode) || PC_BUILD_MODES[0];

  const evaluation = useMemo(() => evaluatePcCompatibility(slots), [slots]);
  const budgetSummary = useMemo(
    () => calculateBudgetSummary(slots, currentPcBuild.budget),
    [slots, currentPcBuild.budget]
  );

  const selectedCount = useMemo(
    () => Object.values(slots).filter(Boolean).length,
    [slots]
  );

  const activeSlot = PC_COMPONENT_SLOTS.find((s) => s.key === activeSlotKey) || null;

  const pickerCandidates = useMemo(() => {
    if (!activeSlot) return [];
    const source = fixtureMode
      ? PC_TEST_FIXTURES[activeSlot.key] || []
      : getRealCatalogueOptionsForSlot(activeSlot);

    const q = pickerSearch.trim().toLowerCase();
    return source
      .filter((item) => {
        if (!q) return true;
        return `${item.title} ${item.brand} ${item.specs || ""}`.toLowerCase().includes(q);
      })
      .map((item) => {
        const previewEval = evaluatePcCompatibility({ ...slots, [activeSlot.key]: item });
        const relevantRules = previewEval.rules.filter((r) =>
          r.slots.includes(activeSlot.key)
        );
        const hasConflict = relevantRules.some(
          (r) => r.status === COMPATIBILITY_STATUS.INCOMPATIBLE
        );
        const hasUnavailable = relevantRules.some(
          (r) => r.status === COMPATIBILITY_STATUS.UNAVAILABLE
        );
        const hasWarning = relevantRules.some(
          (r) => r.status === COMPATIBILITY_STATUS.WARNING
        );
        const status = hasConflict
          ? COMPATIBILITY_STATUS.INCOMPATIBLE
          : hasUnavailable
          ? COMPATIBILITY_STATUS.UNAVAILABLE
          : hasWarning
          ? COMPATIBILITY_STATUS.WARNING
          : COMPATIBILITY_STATUS.COMPATIBLE;
        return { item, status, relevantRules };
      })
      .filter((entry) =>
        onlyCompatible ? entry.status !== COMPATIBILITY_STATUS.INCOMPATIBLE : true
      );
  }, [activeSlot, fixtureMode, pickerSearch, onlyCompatible, slots]);

  const statusMeta = STATUS_META[evaluation.overallStatus];
  const StatusIcon = statusMeta.Icon;

  const handleShareBuild = async () => {
    const summaryLines = [
      `${currentPcBuild.name} (${selectedModeObj.label})`,
      `Budget: ₹${Number(currentPcBuild.budget || 0).toLocaleString("en-IN")}`,
      `Estimated Total: ${formatINR(budgetSummary.totalPrice)}`,
      `Status: ${statusMeta.label}`,
      ...PC_COMPONENT_SLOTS.filter((s) => slots[s.key]).map(
        (s) => `- ${s.label}: ${slots[s.key].title} (${formatINR(slots[s.key].price)})`
      ),
    ];
    const text = summaryLines.join("\n");
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: currentPcBuild.name, text });
        showToast("Build summary shared");
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        showToast("Build summary copied to clipboard");
        return;
      }
    } catch {
      // User cancelled or clipboard denied
    }
    showToast("Share preview prepared (copy unavailable in this browser)");
  };

  const handleAddCompleteBuild = () => {
    if (fixtureMode) {
      showToast("Technical test fixtures cannot enter the commercial cart");
      return;
    }
    if (!evaluation.canAddToCart) {
      showToast(
        evaluation.overallStatus === COMPATIBILITY_STATUS.INCOMPATIBLE
          ? "Resolve incompatible components before adding to cart"
          : "Select all required components before adding build to cart"
      );
      return;
    }
    const added = addToCart({
      id: `pc-build-${currentPcBuild.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${selectedCount}`,
      name: currentPcBuild.name,
      price: budgetSummary.totalPrice,
      priceLabel: formatINR(budgetSummary.totalPrice),
      variantLabel: `${selectedModeObj.label} · ${selectedCount} parts`,
      categorySlug: "computers",
      subcategorySlug: "custom-pcs",
      image: "/images/stitch/stitch-01-874d5d72d38f.jpg",
      isBuildBundle: true,
      buildMeta: {
        mode: selectedModeObj.label,
        partCount: selectedCount,
        status: statusMeta.label,
        fixtureMode: false,
        parts: PC_COMPONENT_SLOTS.filter((s) => slots[s.key]).map((s) => ({
          slot: s.label,
          title: slots[s.key].title,
          price: slots[s.key].price,
        })),
      },
    });
    if (added) setIsCartOpen(true);
  };

  const handleToggleFixtureMode = () => {
    const next = !fixtureMode;
    updatePcBuildMeta({
      fixtureMode: next,
      slots: {},
    });
    showToast(
      next
        ? "Switched to Technical Test Fixtures (NOT for sale)"
        : "Switched to live demo catalogue (honest empty states)"
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2 print:hidden">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">Build a PC</span>
      </nav>

      {/* Hero Header */}
      <section className="rounded-xl bg-deep-charcoal text-on-deep-charcoal p-6 sm:p-10 border border-dark-outline-variant mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
              <Cpu className="w-3.5 h-3.5" />
              NEHA CUSTOM PC LAB · PHASE 1C
            </span>
            <h1 className="font-display text-display-md-mobile sm:text-display-lg mt-3">
              Build Your Custom PC.
            </h1>
            <p className="font-body text-body-md sm:text-body-lg text-secondary mt-2">
              Choose a build profile, set your target budget, inspect live compatibility checks and estimate power draw. All pricing shown is demonstration data.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={handleToggleFixtureMode}
              data-testid="toggle-fixture-mode"
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-label text-label-sm border transition-colors ${
                fixtureMode
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-dark-surface-container text-on-deep-charcoal border-dark-outline-variant hover:border-tertiary"
              }`}
            >
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                {fixtureMode
                  ? "Exit Technical Test Fixtures"
                  : "Load Technical Test Fixtures"}
              </span>
            </button>
          </div>
        </div>

        {fixtureMode && (
          <div className="mt-5 rounded-DEFAULT bg-primary/15 border border-primary/50 p-3.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-on-deep-charcoal">
              <strong>Isolated Technical Test Fixtures Active — NOT FOR SALE.</strong>{" "}
              These non-commercial records exist strictly to exercise the 16-rule compatibility and power estimation engine. They do not appear in the live catalogue or search.
            </p>
          </div>
        )}
      </section>

      {/* Build Modes + Budget Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6 print:hidden">
        {/* Build Modes */}
        <div className="lg:col-span-7 rounded-xl bg-warm-cream border border-outline-variant p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-headline text-headline-sm text-on-warm-cream">
              1. Choose Build Mode
            </h2>
            <span className="font-label text-label-sm text-muted-text">
              {PC_BUILD_MODES.length} profiles
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PC_BUILD_MODES.map((mode) => {
              const active = currentPcBuild.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    updatePcBuildMeta({
                      mode: mode.id,
                      budget: mode.defaultBudget,
                    })
                  }
                  className={`px-3.5 py-2 rounded-full font-label text-label-sm border transition-colors ${
                    active
                      ? "bg-deep-charcoal text-on-deep-charcoal border-deep-charcoal"
                      : "bg-surface text-on-surface border-outline-variant hover:border-deep-charcoal"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
          <p className="font-body text-body-sm text-on-warm-cream/85 mt-3">
            {selectedModeObj.summary}
          </p>
        </div>

        {/* Budget Selection */}
        <div className="lg:col-span-5 rounded-xl bg-soft-lavender border border-outline-variant p-5 sm:p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-soft-lavender">
              2. Target Budget
            </h2>
            <span className="font-label text-label-sm text-on-soft-lavender/75">
              User range only
            </span>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="pc-budget-input" className="sr-only">
              Custom budget in INR
            </label>
            <div className="flex items-center bg-surface border border-outline-variant rounded-DEFAULT px-3 py-2 flex-1">
              <span className="font-mono text-mono-md text-muted-text mr-1.5">₹</span>
              <input
                id="pc-budget-input"
                type="number"
                min={10000}
                max={500000}
                step={5000}
                value={currentPcBuild.budget}
                onChange={(e) =>
                  updatePcBuildMeta({
                    budget: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full bg-transparent border-none p-0 font-mono text-mono-md text-on-surface focus:ring-0 tabular-nums"
              />
            </div>
            <span className="font-mono text-mono-sm text-on-soft-lavender tabular-nums shrink-0">
              {budgetSummary.utilisationPercent}% used
            </span>
          </div>

          <input
            type="range"
            aria-label="Target budget slider"
            min={15000}
            max={300000}
            step={5000}
            value={Math.min(300000, Math.max(15000, currentPcBuild.budget))}
            onChange={(e) => updatePcBuildMeta({ budget: Number(e.target.value) })}
            className="w-full accent-deep-charcoal"
          />

          {/* Budget Utilisation Bar */}
          <div className="h-2.5 w-full rounded-full bg-surface overflow-hidden border border-outline-variant/60">
            <div
              className={`h-full transition-all duration-300 ${
                budgetSummary.isOverBudget ? "bg-error" : "bg-deep-charcoal"
              }`}
              style={{
                width: `${Math.min(100, Math.max(0, budgetSummary.utilisationPercent))}%`,
              }}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PC_BUDGET_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => updatePcBuildMeta({ budget: preset.target })}
                className="px-2.5 py-1 rounded-full bg-surface border border-outline-variant font-label text-label-sm text-on-surface hover:bg-tertiary transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {budgetSummary.isOverBudget && (
            <p className="font-label text-label-sm text-error flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Over budget by {formatINR(budgetSummary.overBy)}
            </p>
          )}
        </div>
      </section>

      {/* Main Split: 15 Component Slots + Sticky Build Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 15 Slots */}
        <div className="xl:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              3. Component Selection ({selectedCount} / {PC_COMPONENT_SLOTS.length})
            </h2>
            <span className="font-body text-body-sm text-muted-text">
              {fixtureMode
                ? "Using isolated technical fixtures"
                : "Live catalogue currently has 0 PC component SKUs"}
            </span>
          </div>

          {PC_COMPONENT_SLOTS.map((slot, index) => {
            const chosen = slots[slot.key] || null;
            const slotRules = evaluation.rules.filter((r) =>
              r.slots.includes(slot.key)
            );
            const worstStatus = slotRules.some(
              (r) => r.status === COMPATIBILITY_STATUS.INCOMPATIBLE
            )
              ? COMPATIBILITY_STATUS.INCOMPATIBLE
              : slotRules.some((r) => r.status === COMPATIBILITY_STATUS.UNAVAILABLE)
              ? COMPATIBILITY_STATUS.UNAVAILABLE
              : slotRules.some((r) => r.status === COMPATIBILITY_STATUS.WARNING)
              ? COMPATIBILITY_STATUS.WARNING
              : null;
            const badge = worstStatus ? STATUS_META[worstStatus] : null;
            const optionsCount = fixtureMode
              ? (PC_TEST_FIXTURES[slot.key] || []).length
              : getRealCatalogueOptionsForSlot(slot).length;

            return (
              <div
                key={slot.key}
                data-testid={`pc-slot-${slot.key}`}
                className="rounded-xl bg-surface border border-outline-variant p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-deep-charcoal/50 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span className="w-8 h-8 rounded-full bg-surface-container-high font-mono text-mono-sm text-on-surface flex items-center justify-center shrink-0 tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        {slot.label}
                      </h3>
                      {slot.required ? (
                        <span className="px-2 py-0.5 rounded-full bg-warm-cream text-on-warm-cream font-label text-label-sm">
                          Required
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-muted-text font-label text-label-sm">
                          Optional
                        </span>
                      )}
                      {badge && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm border ${badge.className}`}
                        >
                          <badge.Icon className="w-3 h-3" />
                          {badge.label}
                        </span>
                      )}
                    </div>

                    {chosen ? (
                      <div className="mt-2 flex items-center gap-3">
                        <img
                          src={chosen.image}
                          alt={chosen.title}
                          className="w-12 h-12 rounded-sm object-cover shrink-0 bg-surface-container"
                        />
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-on-surface truncate">
                            {chosen.title}
                          </p>
                          <p className="font-body text-body-sm text-muted-text truncate">
                            {chosen.specs}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-body-sm text-muted-text mt-1">
                        {slot.description}
                        {optionsCount === 0 && (
                          <span className="block text-xs mt-0.5">
                            No commercial inventory currently listed in this slot.
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                  {chosen && (
                    <span className="font-mono text-mono-md text-on-surface tabular-nums mr-1">
                      {formatINR(chosen.price)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSlotKey(slot.key);
                      setPickerSearch("");
                      setOnlyCompatible(false);
                    }}
                    className="px-4 py-2 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    {chosen ? "Change" : "Select"}
                  </button>
                  {chosen && (
                    <button
                      type="button"
                      onClick={() => setPcBuildSlot(slot.key, null)}
                      aria-label={`Remove ${slot.label}`}
                      className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center text-muted-text hover:text-error hover:border-error transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Sticky Build Summary Panel */}
        <aside className="xl:col-span-4 xl:sticky xl:top-32 flex flex-col gap-4">
          <div className="rounded-xl bg-surface border border-outline-variant p-5 flex flex-col gap-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <label htmlFor="pc-build-name" className="font-label text-label-sm text-muted-text block mb-1">
                  BUILD NAME
                </label>
                <input
                  id="pc-build-name"
                  type="text"
                  value={currentPcBuild.name}
                  onChange={(e) => updatePcBuildMeta({ name: e.target.value })}
                  className="w-full rounded-DEFAULT border border-outline-variant px-3 py-1.5 font-headline text-headline-sm text-on-surface focus:border-deep-charcoal focus:ring-0"
                />
              </div>
            </div>

            {/* Compatibility Status Banner */}
            <div
              data-testid="pc-overall-status"
              className={`rounded-DEFAULT border p-3.5 flex items-start gap-2.5 ${statusMeta.className}`}
            >
              <StatusIcon className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-headline text-label-lg">{statusMeta.label}</p>
                <p className="font-body text-body-sm opacity-90">
                  {evaluation.missingRequiredSlots.length > 0
                    ? `${evaluation.missingRequiredSlots.length} required component(s) remaining.`
                    : "All required component slots filled."}
                </p>
              </div>
            </div>

            {/* Totals */}
            <div className="rounded-DEFAULT bg-surface-container border border-outline-variant p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-muted-text">Estimated Total (Demo)</span>
                <span className="font-mono text-headline-md text-on-surface tabular-nums">
                  {formatINR(budgetSummary.totalPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between text-body-sm">
                <span className="text-muted-text">Target Budget</span>
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  {formatINR(budgetSummary.budget, { sample: false })}
                </span>
              </div>
              <div className="flex items-center justify-between text-body-sm pt-2 border-t border-outline-variant">
                <span className="text-muted-text">
                  {budgetSummary.isOverBudget ? "Over Budget" : "Remaining Budget"}
                </span>
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    budgetSummary.isOverBudget ? "text-error" : "text-on-surface"
                  }`}
                >
                  {formatINR(Math.abs(budgetSummary.remaining), { sample: false })}
                </span>
              </div>
            </div>

            {/* Power Estimation */}
            <div className="rounded-DEFAULT bg-warm-cream border border-outline-variant p-4 flex flex-col gap-1.5">
              <p className="font-label text-label-sm text-on-warm-cream">
                ESTIMATED POWER DRAW (ESTIMATE ONLY)
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-body text-body-sm text-on-warm-cream/90">
                <span>CPU TDP:</span>
                <span className="font-mono text-right tabular-nums">
                  {evaluation.power.cpuWatts !== null ? `${evaluation.power.cpuWatts}W` : "Unavailable"}
                </span>
                <span>GPU TDP:</span>
                <span className="font-mono text-right tabular-nums">
                  {evaluation.power.gpuWatts !== null ? `${evaluation.power.gpuWatts}W` : "Unavailable"}
                </span>
                <span>Other / Overhead:</span>
                <span className="font-mono text-right tabular-nums">
                  {evaluation.power.otherWatts}W
                </span>
                <span className="font-label">Total Est. Load:</span>
                <span className="font-mono font-label text-right tabular-nums">
                  {evaluation.power.totalEstimatedWatts !== null
                    ? `${evaluation.power.totalEstimatedWatts}W`
                    : "Unavailable"}
                </span>
                <span>Recommended PSU:</span>
                <span className="font-mono text-right tabular-nums">
                  {evaluation.power.recommendedPsuWatts !== null
                    ? `${evaluation.power.recommendedPsuWatts}W`
                    : "Unavailable"}
                </span>
                <span>PSU Headroom:</span>
                <span className="font-mono text-right tabular-nums">
                  {evaluation.power.headroomWatts !== null
                    ? `${evaluation.power.headroomWatts}W (${evaluation.power.headroomPercent}%)`
                    : "Unavailable"}
                </span>
              </div>
              {evaluation.power.missingPowerComponents.length > 0 && (
                <p className="font-body text-body-sm text-muted-text mt-1">
                  Missing power specs: {evaluation.power.missingPowerComponents.join(", ")}
                </p>
              )}
            </div>

            {/* Primary Actions */}
            <div className="flex flex-col gap-2 print:hidden">
              <button
                type="button"
                data-testid="add-build-to-cart"
                disabled={!evaluation.canAddToCart}
                onClick={handleAddCompleteBuild}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-primary text-on-primary font-label text-label-lg hover:bg-primary/90 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Complete Build to Cart
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => savePcBuild()}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm hover:opacity-90"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Build
                </button>
                <button
                  type="button"
                  onClick={() => setQuoteModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full border border-deep-charcoal text-on-surface font-label text-label-sm hover:bg-soft-lavender"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Request Quote
                </button>
                <button
                  type="button"
                  onClick={handleShareBuild}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-high"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-high"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>

              <button
                type="button"
                onClick={resetPcBuild}
                className="inline-flex items-center justify-center gap-1.5 py-2 font-label text-label-sm text-muted-text hover:text-error"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Build
              </button>
            </div>

            {/* Compatibility Rule Breakdown */}
            <div className="border-t border-outline-variant pt-3">
              <button
                type="button"
                onClick={() => setRulesExpanded((v) => !v)}
                className="w-full flex items-center justify-between font-label text-label-sm text-on-surface"
              >
                <span>COMPATIBILITY CHECKS ({evaluation.rules.length})</span>
                {rulesExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {rulesExpanded && (
                <ul className="mt-2.5 flex flex-col gap-2">
                  {evaluation.rules.length === 0 ? (
                    <li className="font-body text-body-sm text-muted-text">
                      Select compatible components to activate rule-by-rule checks.
                    </li>
                  ) : (
                    evaluation.rules.map((r) => {
                      const meta = STATUS_META[r.status];
                      return (
                        <li
                          key={r.id}
                          className="rounded-sm bg-surface-container border border-outline-variant p-2.5 text-body-sm"
                        >
                          <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface">
                            <meta.Icon className="w-3.5 h-3.5 shrink-0" />
                            <span>{r.label}</span>
                          </div>
                          <p className="text-muted-text mt-0.5 text-xs">{r.message}</p>
                        </li>
                      );
                    })
                  )}
                </ul>
              )}
            </div>
          </div>

          {/* Saved Builds List */}
          <div className="rounded-xl bg-surface border border-outline-variant p-5 print:hidden">
            <h3 className="font-headline text-headline-sm text-on-surface mb-3">
              Saved Builds ({savedPcBuilds.length})
            </h3>
            {savedPcBuilds.length === 0 ? (
              <p className="font-body text-body-sm text-muted-text">
                Saved configurations are stored locally in versioned browser storage.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {savedPcBuilds.map((b) => (
                  <li
                    key={b.id}
                    className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3 flex flex-col gap-2"
                  >
                    {renamingId === b.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="flex-1 rounded-sm border border-outline-variant px-2 py-1 text-body-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            renamePcBuild(b.id, renameText);
                            setRenamingId(null);
                          }}
                          className="px-2.5 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-on-surface truncate">
                          {b.name}
                        </span>
                        <span className="font-mono text-mono-sm text-muted-text tabular-nums">
                          {Object.keys(b.slots || {}).length} parts
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 font-label text-label-sm">
                      <button
                        type="button"
                        onClick={() => loadPcBuild(b)}
                        className="text-on-surface underline hover:text-primary"
                      >
                        Edit / Load
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(b.id);
                          setRenameText(b.name);
                        }}
                        className="text-muted-text hover:text-on-surface"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicatePcBuild(b.id)}
                        className="inline-flex items-center gap-0.5 text-muted-text hover:text-on-surface"
                      >
                        <Copy className="w-3 h-3" /> Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePcBuild(b.id)}
                        className="text-error hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Component Picker Modal */}
      {activeSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Select ${activeSlot.label}`}
          className="fixed inset-0 z-50 bg-deep-charcoal/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveSlotKey(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] bg-surface rounded-xl border border-outline-variant p-5 sm:p-6 flex flex-col gap-4 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-headline text-headline-md text-on-surface">
                  Select {activeSlot.label}
                </h3>
                <p className="font-body text-body-sm text-muted-text">
                  {fixtureMode
                    ? "Showing isolated technical test fixtures (NOT for sale)"
                    : "Showing real demo catalogue entries only"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlotKey(null)}
                aria-label="Close component selector"
                className="w-9 h-9 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface-container-high"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex items-center flex-1 rounded-full bg-surface-container border border-outline-variant px-3.5 py-2">
                <Search className="w-4 h-4 text-muted-text mr-2 shrink-0" />
                <input
                  type="search"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={`Search ${activeSlot.label.toLowerCase()}...`}
                  className="w-full bg-transparent border-none p-0 text-body-sm focus:ring-0"
                />
              </div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-outline-variant font-label text-label-sm cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={onlyCompatible}
                  onChange={(e) => setOnlyCompatible(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                Hide incompatible
              </label>
              {pickerCandidates.length >= 2 && (
                <button
                  type="button"
                  onClick={() =>
                    setCompareSlotItems(pickerCandidates.slice(0, 3).map((c) => c.item))
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-soft-lavender text-on-soft-lavender font-label text-label-sm shrink-0"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Compare
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 pr-1 flex flex-col gap-2.5">
              {pickerCandidates.length === 0 ? (
                <div className="rounded-DEFAULT bg-warm-cream border border-outline-variant p-8 text-center">
                  <p className="font-headline text-headline-sm text-on-warm-cream">
                    No {activeSlot.label.toLowerCase()} available in the live demo catalogue
                  </p>
                  <p className="font-body text-body-sm text-on-warm-cream/85 mt-1.5 max-w-md mx-auto">
                    We never fabricate commercial inventory. To test the compatibility engine rules interactively, enable{" "}
                    <strong>Load Technical Test Fixtures</strong> on the PC Builder header.
                  </p>
                </div>
              ) : (
                pickerCandidates.map(({ item, status, relevantRules }) => {
                  const meta = STATUS_META[status];
                  return (
                    <div
                      key={item.id}
                      className="rounded-DEFAULT bg-surface-container border border-outline-variant p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-14 h-14 rounded-sm object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-headline text-label-lg text-on-surface">
                              {item.title}
                            </p>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm border ${meta.className}`}
                            >
                              <meta.Icon className="w-3 h-3" />
                              {meta.label}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-muted-text mt-0.5">
                            {item.specs}
                          </p>
                          {relevantRules.length > 0 && status !== COMPATIBILITY_STATUS.COMPATIBLE && (
                            <p className="font-body text-xs text-error mt-1">
                              {relevantRules
                                .filter((r) => r.status !== COMPATIBILITY_STATUS.COMPATIBLE)
                                .map((r) => r.message)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                          {formatINR(item.price)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setPcBuildSlot(activeSlot.key, item);
                            setActiveSlotKey(null);
                            showToast(`Selected ${item.title}`);
                          }}
                          className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:bg-primary/90"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Inline Slot Comparison Modal */}
      {compareSlotItems && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare components"
          className="fixed inset-0 z-50 bg-deep-charcoal/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCompareSlotItems(null)}
        >
          <div
            className="w-full max-w-3xl bg-surface rounded-xl border border-outline-variant p-5 sm:p-6 overflow-x-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline text-headline-md">Component Spec Comparison</h3>
              <button
                type="button"
                onClick={() => setCompareSlotItems(null)}
                aria-label="Close comparison"
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-body-sm min-w-[480px]">
                <thead>
                  <tr className="border-b border-outline-variant">
                    <th className="py-2 pr-4 font-label text-muted-text">Spec</th>
                    {compareSlotItems.map((it) => (
                      <th key={it.id} className="py-2 px-3 font-headline text-on-surface">
                        {it.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-outline-variant/60">
                    <td className="py-2 pr-4 font-label text-muted-text">Sample Price</td>
                    {compareSlotItems.map((it) => (
                      <td key={it.id} className="py-2 px-3 font-mono tabular-nums">
                        {formatINR(it.price)}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-outline-variant/60">
                    <td className="py-2 pr-4 font-label text-muted-text">Summary</td>
                    {compareSlotItems.map((it) => (
                      <td key={it.id} className="py-2 px-3">{it.specs}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Quote Request Preview Modal */}
      {quoteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Custom quote preview"
          className="fixed inset-0 z-50 bg-deep-charcoal/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuoteModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface rounded-xl border border-outline-variant p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-headline text-headline-md">Custom Quote Preview</h3>
              <button
                type="button"
                onClick={() => setQuoteModalOpen(false)}
                aria-label="Close quote modal"
                className="w-8 h-8 rounded-full border border-outline-variant flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-body text-body-sm text-muted-text">
              <strong>Frontend preview only.</strong> No quotation request is transmitted until backend integration is connected.
            </p>
            <div className="rounded-DEFAULT bg-warm-cream border border-outline-variant p-4 text-body-sm">
              <p className="font-headline text-on-warm-cream">{currentPcBuild.name}</p>
              <p className="text-on-warm-cream/85 mt-1">
                {selectedCount} component(s) selected · Est. {formatINR(budgetSummary.totalPrice)}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                href="/business"
                onClick={() => setQuoteModalOpen(false)}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm"
              >
                Open Bulk Enquiry Page
              </Link>
              <button
                type="button"
                onClick={() => setQuoteModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-outline-variant font-label text-label-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
