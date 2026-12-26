import test from "node:test";
import assert from "node:assert/strict";

import {
  COMPATIBILITY_STATUS,
  evaluatePcCompatibility,
  estimateSystemPower,
  calculateBudgetSummary,
} from "../lib/pcCompatibilityEngine.js";
import { PC_TEST_FIXTURES } from "../data/pcCompatibilityFixtures.js";
import {
  buildCartItemKey,
  calculateCartSummary,
  calculateLineSubtotal,
  upsertCartItem,
} from "../lib/cartMath.js";
import {
  groupProductsForCompare,
  buildComparisonMatrix,
  rowHasDifference,
} from "../lib/compareUtils.js";
import { readVersionedStorage, writeVersionedStorage } from "../lib/storage.js";
import {
  createSavedBuildRecord,
  renameSavedBuild,
  duplicateSavedBuild,
  deleteSavedBuild,
} from "../lib/pcBuildStorage.js";

const byId = (slot, id) => PC_TEST_FIXTURES[slot].find((x) => x.id === id);

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("CPU & Motherboard socket compatibility: matching AM5 passes, mismatch fails", () => {
  const ok = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
  });
  assert.equal(ok.rules.find((r) => r.id === "cpu-mobo-socket").status, COMPATIBILITY_STATUS.COMPATIBLE);

  const bad = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-lga1700-i5"),
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
  });
  assert.equal(bad.rules.find((r) => r.id === "cpu-mobo-socket").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(bad.overallStatus, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(bad.canAddToCart, false);
});

test("BIOS version warning fires when shipped BIOS is older than CPU minBiosVersion", () => {
  const res = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7500f"),
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
  });
  assert.equal(res.rules.find((r) => r.id === "bios-version").status, COMPATIBILITY_STATUS.WARNING);
});

test("RAM generation and DIMM slot compatibility", () => {
  const mismatch = evaluatePcCompatibility({
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
    ram: byId("ram", "fix-ram-ddr4-16gb-2x8"),
  });
  assert.equal(mismatch.rules.find((r) => r.id === "ram-generation").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const tooManyDimms = evaluatePcCompatibility({
    motherboard: byId("motherboard", "fix-mobo-am5-itx-ddr5"),
    ram: byId("ram", "fix-ram-ddr5-128gb-4x32"),
  });
  assert.equal(tooManyDimms.rules.find((r) => r.id === "ram-capacity-slots").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
});

test("Cabinet form factor & GPU length/thickness clearance", () => {
  const ffFail = evaluatePcCompatibility({
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
    cabinet: byId("cabinet", "fix-case-compact-itx"),
  });
  assert.equal(ffFail.rules.find((r) => r.id === "mobo-cabinet-ff").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const gpuFail = evaluatePcCompatibility({
    gpu: byId("gpu", "fix-gpu-flagship-355mm"),
    cabinet: byId("cabinet", "fix-case-compact-itx"),
  });
  assert.equal(gpuFail.rules.find((r) => r.id === "gpu-length").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(gpuFail.rules.find((r) => r.id === "gpu-thickness").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const gpuTight = evaluatePcCompatibility({
    gpu: byId("gpu", "fix-gpu-mid-280mm"),
    cabinet: byId("cabinet", "fix-case-compact-itx"),
  });
  assert.equal(gpuTight.rules.find((r) => r.id === "gpu-length").status, COMPATIBILITY_STATUS.WARNING);
});

test("PSU capacity, manufacturer recommendation and connector validation", () => {
  const lowPsu = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    gpu: byId("gpu", "fix-gpu-flagship-355mm"),
    psu: byId("psu", "fix-psu-450w"),
  });
  assert.equal(lowPsu.rules.find((r) => r.id === "psu-capacity").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(lowPsu.rules.find((r) => r.id === "psu-connectors-gpu").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const warnPsu = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    gpu: byId("gpu", "fix-gpu-flagship-355mm"),
    psu: byId("psu", "fix-psu-650w"),
  });
  assert.equal(warnPsu.rules.find((r) => r.id === "psu-capacity").status, COMPATIBILITY_STATUS.WARNING);

  const goodPsu = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    gpu: byId("gpu", "fix-gpu-flagship-355mm"),
    psu: byId("psu", "fix-psu-850w-atx3"),
  });
  assert.equal(goodPsu.rules.find((r) => r.id === "psu-capacity").status, COMPATIBILITY_STATUS.COMPATIBLE);
  assert.equal(goodPsu.rules.find((r) => r.id === "psu-connectors-gpu").status, COMPATIBILITY_STATUS.COMPATIBLE);

  const power = estimateSystemPower({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    gpu: byId("gpu", "fix-gpu-flagship-355mm"),
    psu: byId("psu", "fix-psu-850w-atx3"),
  });
  assert.equal(power.isEstimate, true);
  assert.ok(power.totalEstimatedWatts > 480);
  assert.ok(power.recommendedPsuWatts >= 850);
});

test("Cooler socket, air height, radiator size & storage slot availability", () => {
  const res = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    motherboard: byId("motherboard", "fix-mobo-am5-itx-ddr5"),
    cabinet: byId("cabinet", "fix-case-compact-itx"),
    cooler: byId("cooler", "fix-cooler-am4-only"),
    primaryStorage: byId("primaryStorage", "fix-ssd-nvme-1tb"),
    secondaryStorage: byId("secondaryStorage", "fix-ssd2-nvme-2tb"),
  });
  assert.equal(res.rules.find((r) => r.id === "cooler-socket").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(res.rules.find((r) => r.id === "cooler-height").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
  assert.equal(res.rules.find((r) => r.id === "storage-connectors").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const aioFail = evaluatePcCompatibility({
    cabinet: byId("cabinet", "fix-case-compact-itx"),
    cooler: byId("cooler", "fix-cooler-aio-360"),
  });
  assert.equal(aioFail.rules.find((r) => r.id === "radiator-size").status, COMPATIBILITY_STATUS.INCOMPATIBLE);
});

test("Integrated graphics check & missing specifications never report compatible", () => {
  const noIgpuNoGpu = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7500f"),
  });
  assert.equal(noIgpuNoGpu.rules.find((r) => r.id === "display-output").status, COMPATIBILITY_STATUS.INCOMPATIBLE);

  const missingSpecs = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-missing-specs"),
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
  });
  assert.equal(missingSpecs.rules.find((r) => r.id === "cpu-mobo-socket").status, COMPATIBILITY_STATUS.UNAVAILABLE);
  assert.equal(missingSpecs.overallStatus, COMPATIBILITY_STATUS.UNAVAILABLE);
  assert.equal(missingSpecs.power.totalEstimatedWatts, null);
});

test("Complete compatible build allows adding to cart", () => {
  const full = evaluatePcCompatibility({
    cpu: byId("cpu", "fix-cpu-am5-7800x3d"),
    motherboard: byId("motherboard", "fix-mobo-am5-atx-ddr5"),
    gpu: byId("gpu", "fix-gpu-mid-280mm"),
    ram: byId("ram", "fix-ram-ddr5-32gb-2x16"),
    primaryStorage: byId("primaryStorage", "fix-ssd-nvme-1tb"),
    psu: byId("psu", "fix-psu-650w"),
    cabinet: byId("cabinet", "fix-case-mid-atx"),
    cooler: byId("cooler", "fix-cooler-air-160"),
  });
  assert.equal(full.isComplete, true);
  assert.equal(full.overallStatus, COMPATIBILITY_STATUS.COMPATIBLE);
  assert.equal(full.canAddToCart, true);
});

test("Budget calculation handles remaining, over-budget and utilisation", () => {
  const b = calculateBudgetSummary(
    { cpu: { price: 38000 }, gpu: { price: 39000 } },
    50000
  );
  assert.equal(b.totalPrice, 77000);
  assert.equal(b.isOverBudget, true);
  assert.equal(b.overBy, 27000);
  assert.equal(b.utilisationPercent, 154);
});

test("Shared cart calculations & duplicate/variant prevention", () => {
  const keyA = buildCartItemKey("nebula-x1-pro-5g", "256GB · Titanium");
  const keyB = buildCartItemKey("nebula-x1-pro-5g", "512GB · Obsidian");
  assert.notEqual(keyA, keyB);

  let items = upsertCartItem([], { id: "nebula-x1-pro-5g", variantLabel: "256GB · Titanium", price: 79990 }, 1);
  items = upsertCartItem(items, { id: "nebula-x1-pro-5g", variantLabel: "256GB · Titanium", price: 79990 }, 2);
  assert.equal(items.length, 1);
  assert.equal(items[0].quantity, 3);
  assert.equal(calculateLineSubtotal(items[0]), 239970);

  const summary = calculateCartSummary(items);
  assert.equal(summary.itemCount, 3);
  assert.equal(summary.subtotal, 239970);
  assert.equal(summary.taxAmount, null);
  assert.equal(summary.shippingAmount, null);
  assert.equal(summary.discountAmount, null);
});

test("Versioned storage & saved build CRUD handle corruption gracefully", () => {
  const storage = makeMemoryStorage();
  storage.setItem("bad", "{broken-json");
  assert.deepEqual(readVersionedStorage("bad", { fallback: [], storage }), []);

  writeVersionedStorage("builds", [createSavedBuildRecord({ name: "Office Rig", budget: 50000 })], { storage });
  const loaded = readVersionedStorage("builds", { fallback: [], validate: Array.isArray, storage });
  assert.equal(loaded.length, 1);

  assert.deepEqual(
    readVersionedStorage("builds", { expectedVersion: 99, fallback: [], storage }),
    []
  );

  const renamed = renameSavedBuild(loaded, loaded[0].id, "Studio Rig");
  assert.equal(renamed[0].name, "Studio Rig");
  const duped = duplicateSavedBuild(renamed, renamed[0].id);
  assert.equal(duped.length, 2);
  assert.equal(deleteSavedBuild(duped, duped[0].id).length, 1);
});

test("Product comparison groups categories separately and highlights differences", () => {
  const groups = groupProductsForCompare([
    { id: "a", categorySlug: "mobiles", category: "Mobiles", brand: "X", price: 50000, specifications: [{ label: "Storage", value: "256GB" }] },
    { id: "b", categorySlug: "mobiles", category: "Mobiles", brand: "Y", price: 60000, specifications: [{ label: "Storage", value: "512GB" }] },
    { id: "c", categorySlug: "home-appliances", category: "Home Appliances", brand: "Z", price: 30000, specifications: [{ label: "Capacity", value: "265L" }] },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(rowHasDifference(["256GB", "512GB"]), true);
  assert.equal(rowHasDifference(["256GB", "256GB"]), false);

  const mobileMatrix = buildComparisonMatrix(groups[0].items);
  const storageRow = mobileMatrix.find((r) => r.label === "Storage");
  assert.equal(storageRow.differs, true);
  assert.equal(mobileMatrix.some((r) => r.label === "Capacity"), false);
});
