/**
 * Configurable Indian GST Calculation Engine (Integer Paise).
 *
 * - ZERO hardcoded universal GST rate: callers pass configured `rateBps` (e.g., 1800 = 18.00%, 0 = unconfigured).
 * - Supports tax-inclusive, tax-exclusive, and unconfigured modes.
 * - Splits intra-state cleanly into CGST + SGST (deterministic 1-paise rounding) or inter-state IGST.
 */
function calculateLineGst({
  grossPaise = 0,
  discountPaise = 0,
  taxMode = "unconfigured",
  rateBps = 0,
  isInterState = false,
} = {}) {
  const netAfterDisc = Math.max(0, Math.round(Number(grossPaise) || 0) - Math.round(Number(discountPaise) || 0));
  const rate = Math.max(0, Math.round(Number(rateBps) || 0));

  if (taxMode === "unconfigured" || rate === 0) {
    return {
      taxablePaise: netAfterDisc,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 0,
      taxPaise: 0,
      lineTotalPaise: netAfterDisc,
    };
  }

  let taxablePaise;
  let taxPaise;
  if (taxMode === "inclusive") {
    taxablePaise = Math.round((netAfterDisc * 10000) / (10000 + rate));
    taxPaise = netAfterDisc - taxablePaise;
  } else {
    taxablePaise = netAfterDisc;
    taxPaise = Math.round((taxablePaise * rate) / 10000);
  }

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;
  if (isInterState) {
    igstPaise = taxPaise;
  } else {
    cgstPaise = Math.floor(taxPaise / 2);
    sgstPaise = taxPaise - cgstPaise; // Absorbs odd paise deterministically
  }

  const lineTotalPaise = taxMode === "inclusive" ? netAfterDisc : taxablePaise + taxPaise;
  return { taxablePaise, cgstPaise, sgstPaise, igstPaise, taxPaise, lineTotalPaise };
}

function paiseToWordsINR(paise) {
  const rupees = Math.floor(Math.max(0, Number(paise) || 0) / 100);
  const remPaise = Math.round(Math.max(0, Number(paise) || 0) % 100);
  return remPaise > 0
    ? `INR ${rupees.toLocaleString("en-IN")} and ${remPaise} paise only`
    : `INR ${rupees.toLocaleString("en-IN")} only`;
}

module.exports = { calculateLineGst, paiseToWordsINR };
