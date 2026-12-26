/**
 * Admin ERP Storefront Integration, Audit Logging & CSV Import/Export helpers.
 */

export function createAuditLogEntry({
  actor = "Owner Demo",
  action,
  entity,
  previousValue = null,
  newValue = null,
  reason = "",
  result = "Success (Demo)",
}) {
  return {
    id: `AUD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    entity,
    previousValue,
    newValue,
    reason,
    result,
  };
}

export function validateProductRecord(product = {}, existingProducts = [], editingId = null) {
  const errors = [];
  if (!String(product.title || "").trim()) errors.push("Product name is required.");
  if (!String(product.sku || "").trim()) errors.push("SKU is required.");
  if (!String(product.slug || "").trim()) errors.push("URL slug is required.");

  const skuClean = String(product.sku || "").trim().toLowerCase();
  const slugClean = String(product.slug || "").trim().toLowerCase();
  const barcodeClean = String(product.barcode || "").trim().toLowerCase();

  for (const existing of existingProducts) {
    if (editingId && existing.id === editingId) continue;
    if (skuClean && String(existing.sku || existing.modelRef || "").toLowerCase() === skuClean) {
      errors.push(`Duplicate SKU detected: ${product.sku}`);
    }
    if (slugClean && String(existing.slug || "").toLowerCase() === slugClean) {
      errors.push(`Duplicate URL slug detected: ${product.slug}`);
    }
    if (barcodeClean && existing.barcode && String(existing.barcode).toLowerCase() === barcodeClean) {
      errors.push(`Duplicate barcode detected: ${product.barcode}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function canPermanentlyDeleteProduct(productId, referencedProductIds = []) {
  return !referencedProductIds.includes(productId);
}

/**
 * Validate synthetic bulk CSV rows without mutating existing records on error.
 */
export function validateBulkImportRows(rows = [], existingSkus = []) {
  const seenSkus = new Set(existingSkus.map((s) => String(s).toLowerCase()));
  const seenBarcodes = new Set();
  const validRows = [];
  const errors = [];

  rows.forEach((row, idx) => {
    const lineNo = idx + 2;
    const sku = String(row.sku || "").trim().toLowerCase();
    const barcode = String(row.barcode || "").trim().toLowerCase();
    const title = String(row.title || "").trim();
    const price = Number(row.price);

    if (!title || !sku || !Number.isFinite(price) || price < 0) {
      errors.push({ lineNo, reason: "Missing title/SKU or invalid negative price." });
      return;
    }
    if (seenSkus.has(sku)) {
      errors.push({ lineNo, reason: `Duplicate SKU: ${row.sku}` });
      return;
    }
    if (barcode && seenBarcodes.has(barcode)) {
      errors.push({ lineNo, reason: `Duplicate barcode: ${row.barcode}` });
      return;
    }
    seenSkus.add(sku);
    if (barcode) seenBarcodes.add(barcode);
    validRows.push(row);
  });

  return {
    ok: errors.length === 0,
    validCount: validRows.length,
    errorCount: errors.length,
    validRows,
    errors,
  };
}

export function toCsvString(headers = [], rows = []) {
  const esc = (v) => {
    let s = String(v ?? "");
    // Neutralize spreadsheet formula injection (CWE-1236)
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.map(esc).join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\n");
}

export function mergeEffectiveCatalogue(baseProducts = [], adminOverrides = {}) {
  const custom = Array.isArray(adminOverrides.created) ? adminOverrides.created : [];
  const patches = adminOverrides.patches || {};
  const combined = [...baseProducts, ...custom].map((p) =>
    patches[p.id] ? { ...p, ...patches[p.id] } : p
  );
  return combined.filter((p) => p.status !== "Archived");
}
