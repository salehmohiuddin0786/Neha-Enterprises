/**
 * Pure product comparison helpers (max 4 items).
 * Groups unrelated product categories so incompatible spec rows are never
 * falsely presented as equivalent.
 */

export const MAX_COMPARE_ITEMS = 4;

export function groupProductsForCompare(products = []) {
  const groups = {};
  for (const product of products) {
    if (!product) continue;
    const key = product.categorySlug || "general";
    if (!groups[key]) {
      groups[key] = {
        categorySlug: key,
        categoryName: product.category || "General Electronics",
        items: [],
      };
    }
    groups[key].items.push(product);
  }
  return Object.values(groups);
}

export function rowHasDifference(values = []) {
  const normalized = values.map((v) =>
    v === null || v === undefined || v === "" ? "—" : String(v).trim().toLowerCase()
  );
  if (normalized.length <= 1) return false;
  return new Set(normalized).size > 1;
}

export function buildComparisonMatrix(groupProducts = []) {
  const list = Array.isArray(groupProducts) ? groupProducts : [];
  if (list.length === 0) return [];

  const coreRows = [
    {
      key: "brand",
      label: "Brand",
      values: list.map((p) => p.brand || "—"),
    },
    {
      key: "price",
      label: "Sample Price",
      values: list.map((p) =>
        Number.isFinite(Number(p.price))
          ? `₹${Number(p.price).toLocaleString("en-IN")}*`
          : "—"
      ),
    },
    {
      key: "condition",
      label: "Condition",
      values: list.map((p) => p.condition || "—"),
    },
    {
      key: "subcategory",
      label: "Subcategory",
      values: list.map((p) => p.subcategory || "—"),
    },
    {
      key: "warranty",
      label: "Warranty",
      values: list.map((p) => p.warrantyNote || "Not specified in demo data"),
    },
  ].map((row) => ({ ...row, differs: rowHasDifference(row.values) }));

  // Collect specification labels present within THIS category group only
  const labelOrder = [];
  const labelSet = new Set();
  for (const p of list) {
    for (const spec of p.specifications || []) {
      const label = spec?.label;
      if (!label || ["Brand", "Category"].includes(label)) continue;
      if (!labelSet.has(label)) {
        labelSet.add(label);
        labelOrder.push(label);
      }
    }
  }

  const specRows = labelOrder.map((label) => {
    const values = list.map((p) => {
      const hit = (p.specifications || []).find((s) => s.label === label);
      return hit?.value || "Not specified";
    });
    return {
      key: `spec-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      label,
      values,
      differs: rowHasDifference(values),
    };
  });

  return [...coreRows, ...specRows];
}
