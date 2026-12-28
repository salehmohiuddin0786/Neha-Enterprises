/**
 * Pure Integer-Paise Inventory Valuation & Landed Cost Allocation Engine.
 *
 * Supports:
 * - FIFO costing
 * - Weighted-Average costing
 * - Deterministic landed-cost allocation (quantity / value / weight) reconciling EXACTLY to total charge
 *
 * Note: Commercial accounting policy (FIFO vs Weighted-Avg) requires owner/CA approval.
 */

function computeFifoIssue(layers = [], issueQty = 0) {
  let remainingToIssue = Math.max(0, Math.round(Number(issueQty) || 0));
  let totalCostPaise = 0;
  let remainingValuePaise = 0;
  let remainingQty = 0;

  for (const layer of layers) {
    const qty = Math.max(0, Math.round(Number(layer.qty) || 0));
    const unitCost = Math.round(Number(layer.unitCostPaise) || 0);
    if (remainingToIssue > 0) {
      const taken = Math.min(qty, remainingToIssue);
      totalCostPaise += taken * unitCost;
      remainingToIssue -= taken;
      const left = qty - taken;
      remainingQty += left;
      remainingValuePaise += left * unitCost;
    } else {
      remainingQty += qty;
      remainingValuePaise += qty * unitCost;
    }
  }

  return {
    method: "FIFO",
    issuedQty: Math.round(Number(issueQty) || 0) - remainingToIssue,
    shortageQty: remainingToIssue,
    issuedCostPaise: totalCostPaise,
    remainingQty,
    remainingValuePaise,
  };
}

function computeWeightedAverageIssue(layers = [], issueQty = 0) {
  let totalQty = 0;
  let totalValuePaise = 0;
  for (const layer of layers) {
    const qty = Math.max(0, Math.round(Number(layer.qty) || 0));
    const unitCost = Math.round(Number(layer.unitCostPaise) || 0);
    totalQty += qty;
    totalValuePaise += qty * unitCost;
  }
  const avgUnitCostPaise = totalQty > 0 ? Math.round(totalValuePaise / totalQty) : 0;
  const issuedQty = Math.min(totalQty, Math.max(0, Math.round(Number(issueQty) || 0)));
  const issuedCostPaise = issuedQty * avgUnitCostPaise;
  const remainingQty = totalQty - issuedQty;
  const remainingValuePaise = totalValuePaise - issuedCostPaise;

  return {
    method: "WEIGHTED_AVERAGE",
    avgUnitCostPaise,
    issuedQty,
    shortageQty: Math.max(0, Math.round(Number(issueQty) || 0) - issuedQty),
    issuedCostPaise,
    remainingQty,
    remainingValuePaise,
  };
}

function allocateLandedCost(totalChargePaise, lines = [], method = "value") {
  const charge = Math.max(0, Math.round(Number(totalChargePaise) || 0));
  if (!lines.length || charge === 0) {
    return lines.map((l) => ({ ...l, allocatedPaise: 0 }));
  }

  const weights = lines.map((l) => {
    if (method === "quantity") return Math.max(0, Number(l.qty) || 0);
    if (method === "weight") return Math.max(0, Number(l.weightGrams) || 0);
    return Math.max(0, (Number(l.qty) || 0) * (Number(l.unitCostPaise) || 0));
  });
  const totalWeight = weights.reduce((s, w) => s + w, 0);
  if (totalWeight <= 0) return lines.map((l) => ({ ...l, allocatedPaise: 0 }));

  let assigned = 0;
  const allocated = lines.map((l, idx) => {
    if (idx === lines.length - 1) {
      // Last line absorbs remainder so sum(allocatedPaise) === totalChargePaise EXACTLY
      const share = charge - assigned;
      return { ...l, allocatedPaise: share };
    }
    const share = Math.floor((charge * weights[idx]) / totalWeight);
    assigned += share;
    return { ...l, allocatedPaise: share };
  });
  return allocated;
}

module.exports = {
  computeFifoIssue,
  computeWeightedAverageIssue,
  allocateLandedCost,
};
