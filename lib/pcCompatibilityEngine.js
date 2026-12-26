/**
 * Pure JavaScript PC Compatibility & Power Estimation Engine.
 *
 * Rules are completely decoupled from UI components and React.
 * Status taxonomy:
 * - "compatible":   Verified compatible with required specifications present.
 * - "warning":      Usable with caveats (e.g. BIOS update may be needed, tight PSU headroom).
 * - "incompatible": Confirmed conflict between present specifications.
 * - "unavailable":  Essential specifications are missing; NEVER assume compatible.
 */

import {
  DEFAULT_POWER_ESTIMATION_CONFIG,
  REQUIRED_SLOT_KEYS,
} from "./pcBuilderConstants.js";

export const COMPATIBILITY_STATUS = {
  COMPATIBLE: "compatible",
  WARNING: "warning",
  INCOMPATIBLE: "incompatible",
  UNAVAILABLE: "unavailable",
};

const FORM_FACTOR_RANK = {
  "Mini-ITX": 1,
  "Micro-ATX": 2,
  ATX: 3,
  "E-ATX": 4,
};

function getSpec(component, key) {
  return component?.pcSpecs?.[key];
}

function hasValue(val) {
  return val !== undefined && val !== null && val !== "";
}

function parseBiosVersion(version) {
  if (!hasValue(version)) return null;
  const parts = String(version)
    .replace(/[^0-9.]/g, "")
    .split(".")
    .filter(Boolean)
    .map(Number);
  if (!parts.length || parts.some((n) => !Number.isFinite(n))) return null;
  return parts;
}

function compareVersions(a, b) {
  const va = parseBiosVersion(a);
  const vb = parseBiosVersion(b);
  if (!va || !vb) return null;
  const len = Math.max(va.length, vb.length);
  for (let i = 0; i < len; i += 1) {
    const na = va[i] || 0;
    const nb = vb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function rule(id, label, status, message, slots = [], missingFields = []) {
  return { id, label, status, message, slots, missingFields };
}

/**
 * Estimate system power consumption without fabricating missing component specs.
 */
export function estimateSystemPower(build = {}, config = DEFAULT_POWER_ESTIMATION_CONFIG) {
  const cfg = { ...DEFAULT_POWER_ESTIMATION_CONFIG, ...config };
  const cpu = build.cpu || null;
  const gpu = build.gpu || null;
  const psu = build.psu || null;

  const missingPowerComponents = [];

  const cpuWatts = hasValue(getSpec(cpu, "tdpWatts")) ? Number(getSpec(cpu, "tdpWatts")) : null;
  if (cpu && cpuWatts === null) missingPowerComponents.push("Processor (tdpWatts)");

  const gpuWatts = gpu
    ? hasValue(getSpec(gpu, "tdpWatts"))
      ? Number(getSpec(gpu, "tdpWatts"))
      : null
    : 0;
  if (gpu && gpuWatts === null) missingPowerComponents.push("Graphics Card (tdpWatts)");

  const ramWatts = build.ram
    ? hasValue(getSpec(build.ram, "powerWatts"))
      ? Number(getSpec(build.ram, "powerWatts"))
      : null
    : 0;
  const storageSlots = [build.primaryStorage, build.secondaryStorage].filter(Boolean);
  let knownStorageWatts = 0;
  for (const drive of storageSlots) {
    const w = getSpec(drive, "powerWatts");
    if (hasValue(w)) knownStorageWatts += Number(w);
  }
  const coolerWatts = build.cooler && hasValue(getSpec(build.cooler, "powerWatts"))
    ? Number(getSpec(build.cooler, "powerWatts"))
    : 0;
  const fanWatts = build.fans && hasValue(getSpec(build.fans, "powerWatts"))
    ? Number(getSpec(build.fans, "powerWatts"))
    : 0;

  const otherWatts =
    (ramWatts ?? 0) +
    knownStorageWatts +
    coolerWatts +
    fanWatts +
    (cpu || gpu ? cfg.overheadWatts : 0);

  const hasCorePowerData =
    (cpu ? cpuWatts !== null : true) && (gpu ? gpuWatts !== null : true);

  const totalEstimatedWatts = hasCorePowerData
    ? (cpuWatts ?? 0) + (gpuWatts ?? 0) + otherWatts
    : null;

  const manufacturerRecommendedPsuWatts =
    gpu && hasValue(getSpec(gpu, "recommendedPsuWatts"))
      ? Number(getSpec(gpu, "recommendedPsuWatts"))
      : null;

  let recommendedPsuWatts = null;
  if (totalEstimatedWatts !== null && totalEstimatedWatts > 0) {
    const calculated =
      Math.ceil(
        (totalEstimatedWatts * cfg.safetyMarginMultiplier) / cfg.roundUpToWatts
      ) * cfg.roundUpToWatts;
    recommendedPsuWatts = Math.max(calculated, manufacturerRecommendedPsuWatts || 0);
  } else if (manufacturerRecommendedPsuWatts) {
    recommendedPsuWatts = manufacturerRecommendedPsuWatts;
  }

  const psuWattage =
    psu && hasValue(getSpec(psu, "wattage")) ? Number(getSpec(psu, "wattage")) : null;
  if (psu && psuWattage === null) missingPowerComponents.push("Power Supply (wattage)");

  const headroomWatts =
    psuWattage !== null && totalEstimatedWatts !== null
      ? psuWattage - totalEstimatedWatts
      : null;
  const headroomPercent =
    psuWattage !== null && totalEstimatedWatts !== null && psuWattage > 0
      ? Math.round(((psuWattage - totalEstimatedWatts) / psuWattage) * 100)
      : null;

  return {
    isEstimate: true,
    safetyMarginMultiplier: cfg.safetyMarginMultiplier,
    overheadAllowanceWatts: cpu || gpu ? cfg.overheadWatts : 0,
    cpuWatts,
    gpuWatts,
    otherWatts: cpu || gpu ? otherWatts : 0,
    totalEstimatedWatts,
    manufacturerRecommendedPsuWatts,
    recommendedPsuWatts,
    psuWattage,
    headroomWatts,
    headroomPercent,
    missingPowerComponents,
  };
}

/**
 * Validate budget utilisation and remaining balance.
 */
export function calculateBudgetSummary(build = {}, budget = 0) {
  const entries = Object.entries(build || {}).filter(([, item]) => Boolean(item));
  let totalPrice = 0;
  const missingPriceSlots = [];

  for (const [slotKey, item] of entries) {
    const p = Number(item.price);
    if (Number.isFinite(p) && p >= 0) {
      totalPrice += p;
    } else {
      missingPriceSlots.push(slotKey);
    }
  }

  const targetBudget = Math.max(0, Number(budget) || 0);
  const remaining = targetBudget - totalPrice;
  const isOverBudget = targetBudget > 0 && totalPrice > targetBudget;
  const utilisationPercent =
    targetBudget > 0 ? Math.round((totalPrice / targetBudget) * 100) : 0;

  return {
    budget: targetBudget,
    totalPrice,
    remaining,
    isOverBudget,
    overBy: isOverBudget ? totalPrice - targetBudget : 0,
    utilisationPercent,
    missingPriceSlots,
  };
}

/**
 * Evaluate all compatibility rules for a given component map.
 */
export function evaluatePcCompatibility(build = {}, config = DEFAULT_POWER_ESTIMATION_CONFIG) {
  const cfg = { ...DEFAULT_POWER_ESTIMATION_CONFIG, ...config };
  const cpu = build.cpu || null;
  const mobo = build.motherboard || null;
  const gpu = build.gpu || null;
  const ram = build.ram || null;
  const primaryStorage = build.primaryStorage || null;
  const secondaryStorage = build.secondaryStorage || null;
  const psu = build.psu || null;
  const cabinet = build.cabinet || null;
  const cooler = build.cooler || null;

  const rules = [];

  // 1. CPU & Motherboard socket compatibility
  if (cpu && mobo) {
    const cpuSocket = getSpec(cpu, "socket");
    const moboSocket = getSpec(mobo, "socket");
    if (!hasValue(cpuSocket) || !hasValue(moboSocket)) {
      rules.push(
        rule(
          "cpu-mobo-socket",
          "CPU & Motherboard Socket",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Socket information is missing for the selected processor or motherboard.",
          ["cpu", "motherboard"],
          [!hasValue(cpuSocket) ? "cpu.socket" : null, !hasValue(moboSocket) ? "motherboard.socket" : null].filter(Boolean)
        )
      );
    } else if (cpuSocket === moboSocket) {
      rules.push(
        rule(
          "cpu-mobo-socket",
          "CPU & Motherboard Socket",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `Both use socket ${cpuSocket}.`,
          ["cpu", "motherboard"]
        )
      );
    } else {
      rules.push(
        rule(
          "cpu-mobo-socket",
          "CPU & Motherboard Socket",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `CPU socket (${cpuSocket}) does not match motherboard socket (${moboSocket}).`,
          ["cpu", "motherboard"]
        )
      );
    }

    // 2. Chipset & supported CPU generation
    const cpuGen = getSpec(cpu, "generation");
    const supportedGens = getSpec(mobo, "supportedCpuGenerations");
    if (!hasValue(cpuGen) || !Array.isArray(supportedGens) || supportedGens.length === 0) {
      rules.push(
        rule(
          "chipset-cpu-gen",
          "Chipset & CPU Generation",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "CPU generation or motherboard chipset support list is unavailable.",
          ["cpu", "motherboard"],
          [!hasValue(cpuGen) ? "cpu.generation" : null, !Array.isArray(supportedGens) ? "motherboard.supportedCpuGenerations" : null].filter(Boolean)
        )
      );
    } else if (supportedGens.includes(cpuGen)) {
      rules.push(
        rule(
          "chipset-cpu-gen",
          "Chipset & CPU Generation",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `${getSpec(mobo, "chipset") || "Motherboard"} chipset supports ${cpuGen}.`,
          ["cpu", "motherboard"]
        )
      );
    } else {
      rules.push(
        rule(
          "chipset-cpu-gen",
          "Chipset & CPU Generation",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `${getSpec(mobo, "chipset") || "Selected motherboard"} does not list support for ${cpuGen} processors.`,
          ["cpu", "motherboard"]
        )
      );
    }

    // 3. BIOS version requirement when available
    const minBios = getSpec(cpu, "minBiosVersion");
    const moboBios = getSpec(mobo, "shippedBiosVersion");
    if (hasValue(minBios) && hasValue(moboBios)) {
      const cmp = compareVersions(moboBios, minBios);
      if (cmp === null) {
        rules.push(
          rule(
            "bios-version",
            "BIOS Version Requirement",
            COMPATIBILITY_STATUS.UNAVAILABLE,
            "BIOS version format could not be compared reliably.",
            ["cpu", "motherboard"]
          )
        );
      } else if (cmp >= 0) {
        rules.push(
          rule(
            "bios-version",
            "BIOS Version Requirement",
            COMPATIBILITY_STATUS.COMPATIBLE,
            `Shipped BIOS (${moboBios}) meets minimum required version (${minBios}).`,
            ["cpu", "motherboard"]
          )
        );
      } else {
        rules.push(
          rule(
            "bios-version",
            "BIOS Version Requirement",
            COMPATIBILITY_STATUS.WARNING,
            `Motherboard ships with BIOS ${moboBios}, while CPU specifies ${minBios}. A BIOS update may be required before boot.`,
            ["cpu", "motherboard"]
          )
        );
      }
    } else if (hasValue(minBios) && !hasValue(moboBios)) {
      rules.push(
        rule(
          "bios-version",
          "BIOS Version Requirement",
          COMPATIBILITY_STATUS.WARNING,
          `CPU lists minimum BIOS ${minBios}; verify shipped motherboard BIOS version prior to assembly.`,
          ["cpu", "motherboard"],
          ["motherboard.shippedBiosVersion"]
        )
      );
    }
  }

  // 4. RAM generation & 5. RAM capacity/slots
  if (ram && mobo) {
    const ramType = getSpec(ram, "memoryType");
    const moboRamType = getSpec(mobo, "memoryType");
    if (!hasValue(ramType) || !hasValue(moboRamType)) {
      rules.push(
        rule(
          "ram-generation",
          "RAM Generation (DDR4 / DDR5)",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Memory generation specification is missing for RAM or motherboard.",
          ["ram", "motherboard"],
          [!hasValue(ramType) ? "ram.memoryType" : null, !hasValue(moboRamType) ? "motherboard.memoryType" : null].filter(Boolean)
        )
      );
    } else if (ramType === moboRamType) {
      rules.push(
        rule(
          "ram-generation",
          "RAM Generation (DDR4 / DDR5)",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `Both support ${ramType} memory.`,
          ["ram", "motherboard"]
        )
      );
    } else {
      rules.push(
        rule(
          "ram-generation",
          "RAM Generation (DDR4 / DDR5)",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `RAM is ${ramType}, which is physically and electrically incompatible with this ${moboRamType} motherboard.`,
          ["ram", "motherboard"]
        )
      );
    }

    const modules = getSpec(ram, "modules");
    const capacityGb = getSpec(ram, "capacityGb");
    const dimmSlots = getSpec(mobo, "memorySlots");
    const maxRamGb = getSpec(mobo, "maxMemoryGb");

    if (!hasValue(modules) || !hasValue(capacityGb) || !hasValue(dimmSlots) || !hasValue(maxRamGb)) {
      rules.push(
        rule(
          "ram-capacity-slots",
          "RAM Capacity & Slots",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Missing DIMM slot count or maximum supported memory capacity.",
          ["ram", "motherboard"]
        )
      );
    } else if (Number(modules) > Number(dimmSlots)) {
      rules.push(
        rule(
          "ram-capacity-slots",
          "RAM Capacity & Slots",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `RAM kit has ${modules} modules, but motherboard only provides ${dimmSlots} DIMM slots.`,
          ["ram", "motherboard"]
        )
      );
    } else if (Number(capacityGb) > Number(maxRamGb)) {
      rules.push(
        rule(
          "ram-capacity-slots",
          "RAM Capacity & Slots",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `RAM capacity (${capacityGb}GB) exceeds motherboard limit (${maxRamGb}GB).`,
          ["ram", "motherboard"]
        )
      );
    } else {
      rules.push(
        rule(
          "ram-capacity-slots",
          "RAM Capacity & Slots",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `${capacityGb}GB (${modules}× module) fits within ${dimmSlots} slots / ${maxRamGb}GB max.`,
          ["ram", "motherboard"]
        )
      );
    }
  }

  // 6. Motherboard & Cabinet form factor
  if (mobo && cabinet) {
    const moboFF = getSpec(mobo, "formFactor");
    const supportedFFs = getSpec(cabinet, "supportedFormFactors");
    if (!hasValue(moboFF) || !Array.isArray(supportedFFs) || supportedFFs.length === 0) {
      rules.push(
        rule(
          "mobo-cabinet-ff",
          "Motherboard & Cabinet Form Factor",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Form factor specification is missing for motherboard or cabinet.",
          ["motherboard", "cabinet"]
        )
      );
    } else if (supportedFFs.includes(moboFF)) {
      rules.push(
        rule(
          "mobo-cabinet-ff",
          "Motherboard & Cabinet Form Factor",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `${moboFF} motherboard fits inside cabinet (${supportedFFs.join(", ")}).`,
          ["motherboard", "cabinet"]
        )
      );
    } else {
      const moboRank = FORM_FACTOR_RANK[moboFF];
      const maxSupportedRank = Math.max(...supportedFFs.map((f) => FORM_FACTOR_RANK[f] || 0));
      rules.push(
        rule(
          "mobo-cabinet-ff",
          "Motherboard & Cabinet Form Factor",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `${moboFF} motherboard is not supported by cabinet (supports ${supportedFFs.join(", ")})${moboRank && maxSupportedRank && moboRank > maxSupportedRank ? " — too large." : "."}`,
          ["motherboard", "cabinet"]
        )
      );
    }
  }

  // 7. GPU length clearance & 8. GPU thickness / slot clearance
  if (gpu && cabinet) {
    const gpuLen = getSpec(gpu, "lengthMm");
    const maxGpuLen = getSpec(cabinet, "maxGpuLengthMm");
    if (!hasValue(gpuLen) || !hasValue(maxGpuLen)) {
      rules.push(
        rule(
          "gpu-length",
          "GPU Length Clearance",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "GPU length or cabinet maximum GPU clearance is unavailable.",
          ["gpu", "cabinet"]
        )
      );
    } else if (Number(gpuLen) <= Number(maxGpuLen)) {
      const clearance = Number(maxGpuLen) - Number(gpuLen);
      rules.push(
        rule(
          "gpu-length",
          "GPU Length Clearance",
          clearance < 15 ? COMPATIBILITY_STATUS.WARNING : COMPATIBILITY_STATUS.COMPATIBLE,
          clearance < 15
            ? `Tight fit: GPU length (${gpuLen}mm) leaves only ${clearance}mm clearance in cabinet (${maxGpuLen}mm max).`
            : `GPU length (${gpuLen}mm) fits comfortably within cabinet max (${maxGpuLen}mm).`,
          ["gpu", "cabinet"]
        )
      );
    } else {
      rules.push(
        rule(
          "gpu-length",
          "GPU Length Clearance",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `GPU length (${gpuLen}mm) exceeds cabinet maximum GPU clearance (${maxGpuLen}mm).`,
          ["gpu", "cabinet"]
        )
      );
    }

    const gpuSlots = getSpec(gpu, "thicknessSlots");
    const cabSlots = getSpec(cabinet, "expansionSlots");
    if (!hasValue(gpuSlots) || !hasValue(cabSlots)) {
      rules.push(
        rule(
          "gpu-thickness",
          "GPU Thickness & Slot Clearance",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "GPU slot thickness or cabinet expansion slot count is unavailable.",
          ["gpu", "cabinet"]
        )
      );
    } else if (Number(gpuSlots) <= Number(cabSlots)) {
      rules.push(
        rule(
          "gpu-thickness",
          "GPU Thickness & Slot Clearance",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `GPU (${gpuSlots} slots) fits within cabinet expansion bay (${cabSlots} slots).`,
          ["gpu", "cabinet"]
        )
      );
    } else {
      rules.push(
        rule(
          "gpu-thickness",
          "GPU Thickness & Slot Clearance",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `GPU requires ${gpuSlots} expansion slots, exceeding cabinet capacity (${cabSlots} slots).`,
          ["gpu", "cabinet"]
        )
      );
    }
  }

  // 9. Power estimation & PSU capacity + 10. PSU connectors
  const power = estimateSystemPower(build, cfg);
  if (psu) {
    if (power.psuWattage === null || power.recommendedPsuWatts === null) {
      rules.push(
        rule(
          "psu-capacity",
          "PSU Capacity & Power Headroom",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Essential wattage or TDP specification is missing; cannot verify PSU capacity.",
          ["psu", "cpu", "gpu"],
          power.missingPowerComponents
        )
      );
    } else if (power.psuWattage < power.totalEstimatedWatts) {
      rules.push(
        rule(
          "psu-capacity",
          "PSU Capacity & Power Headroom",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          `Selected PSU (${power.psuWattage}W) is below estimated system load (${power.totalEstimatedWatts}W).`,
          ["psu", "cpu", "gpu"]
        )
      );
    } else if (
      power.manufacturerRecommendedPsuWatts &&
      power.psuWattage < power.manufacturerRecommendedPsuWatts
    ) {
      rules.push(
        rule(
          "psu-capacity",
          "PSU Capacity & Power Headroom",
          COMPATIBILITY_STATUS.WARNING,
          `PSU (${power.psuWattage}W) covers estimated draw (${power.totalEstimatedWatts}W) but is below GPU manufacturer recommendation (${power.manufacturerRecommendedPsuWatts}W).`,
          ["psu", "gpu"]
        )
      );
    } else if (power.headroomPercent !== null && power.headroomPercent < cfg.warningHeadroomPercent) {
      rules.push(
        rule(
          "psu-capacity",
          "PSU Capacity & Power Headroom",
          COMPATIBILITY_STATUS.WARNING,
          `PSU headroom is tight (${power.headroomPercent}% / ${power.headroomWatts}W). Consider ${power.recommendedPsuWatts}W or higher.`,
          ["psu", "cpu", "gpu"]
        )
      );
    } else {
      rules.push(
        rule(
          "psu-capacity",
          "PSU Capacity & Power Headroom",
          COMPATIBILITY_STATUS.COMPATIBLE,
          `${power.psuWattage}W PSU provides ~${power.headroomWatts}W (${power.headroomPercent}%) estimated headroom.`,
          ["psu", "cpu", "gpu"]
        )
      );
    }

    // PSU power connectors (GPU + CPU EPS)
    const psuPcie8 = getSpec(psu, "pcie8PinCount");
    const psu12vhpwr = getSpec(psu, "has12vhpwr");
    const psuEps8 = getSpec(psu, "eps8PinCount");

    if (gpu) {
      const reqConnector = getSpec(gpu, "powerConnector");
      if (!hasValue(reqConnector) || !hasValue(psuPcie8)) {
        rules.push(
          rule(
            "psu-connectors-gpu",
            "GPU Power Connectors",
            COMPATIBILITY_STATUS.UNAVAILABLE,
            "GPU power connector or PSU cable specifications are unavailable.",
            ["psu", "gpu"]
          )
        );
      } else if (reqConnector === "12VHPWR") {
        if (psu12vhpwr === true) {
          rules.push(
            rule(
              "psu-connectors-gpu",
              "GPU Power Connectors",
              COMPATIBILITY_STATUS.COMPATIBLE,
              "PSU includes native 12VHPWR connector required by the GPU.",
              ["psu", "gpu"]
            )
          );
        } else if (Number(psuPcie8) >= 3) {
          rules.push(
            rule(
              "psu-connectors-gpu",
              "GPU Power Connectors",
              COMPATIBILITY_STATUS.WARNING,
              `GPU requires 12VHPWR. PSU lacks native 12VHPWR but provides ${psuPcie8}× PCIe 8-pin cables for an adapter.`,
              ["psu", "gpu"]
            )
          );
        } else {
          rules.push(
            rule(
              "psu-connectors-gpu",
              "GPU Power Connectors",
              COMPATIBILITY_STATUS.INCOMPATIBLE,
              "GPU requires a 12VHPWR connector (or ≥3× 8-pin adapter cables) not provided by this PSU.",
              ["psu", "gpu"]
            )
          );
        }
      } else if (String(reqConnector).includes("8-pin")) {
        const match = String(reqConnector).match(/(\d+)/);
        const needed = match ? Number(match[1]) : 1;
        if (Number(psuPcie8) >= needed) {
          rules.push(
            rule(
              "psu-connectors-gpu",
              "GPU Power Connectors",
              COMPATIBILITY_STATUS.COMPATIBLE,
              `PSU supplies ${psuPcie8}× PCIe 8-pin connectors (GPU needs ${needed}).`,
              ["psu", "gpu"]
            )
          );
        } else {
          rules.push(
            rule(
              "psu-connectors-gpu",
              "GPU Power Connectors",
              COMPATIBILITY_STATUS.INCOMPATIBLE,
              `GPU requires ${needed}× PCIe 8-pin connectors, but PSU only has ${psuPcie8}.`,
              ["psu", "gpu"]
            )
          );
        }
      }
    }

    if (cpu && mobo) {
      const reqEps = getSpec(mobo, "eps8PinRequired");
      if (hasValue(reqEps) && hasValue(psuEps8)) {
        if (Number(psuEps8) >= Number(reqEps)) {
          rules.push(
            rule(
              "psu-connectors-cpu",
              "CPU EPS Power Connectors",
              COMPATIBILITY_STATUS.COMPATIBLE,
              `PSU includes ${psuEps8}× EPS 8-pin cable(s) (motherboard requires ${reqEps}).`,
              ["psu", "motherboard"]
            )
          );
        } else {
          rules.push(
            rule(
              "psu-connectors-cpu",
              "CPU EPS Power Connectors",
              COMPATIBILITY_STATUS.INCOMPATIBLE,
              `Motherboard specifies ${reqEps}× EPS 8-pin connector(s), but PSU only supplies ${psuEps8}.`,
              ["psu", "motherboard"]
            )
          );
        }
      }
    }
  }

  // 11. CPU cooler socket, 12. cooler height & 13. radiator size compatibility
  if (cooler) {
    if (cpu) {
      const cpuSocket = getSpec(cpu, "socket");
      const coolerSockets = getSpec(cooler, "supportedSockets");
      if (!hasValue(cpuSocket) || !Array.isArray(coolerSockets) || coolerSockets.length === 0) {
        rules.push(
          rule(
            "cooler-socket",
            "CPU Cooler Socket Compatibility",
            COMPATIBILITY_STATUS.UNAVAILABLE,
            "Socket mounting information is missing for CPU or cooler.",
            ["cooler", "cpu"]
          )
        );
      } else if (coolerSockets.includes(cpuSocket)) {
        rules.push(
          rule(
            "cooler-socket",
            "CPU Cooler Socket Compatibility",
            COMPATIBILITY_STATUS.COMPATIBLE,
            `Cooler includes mounting hardware for ${cpuSocket}.`,
            ["cooler", "cpu"]
          )
        );
      } else {
        rules.push(
          rule(
            "cooler-socket",
            "CPU Cooler Socket Compatibility",
            COMPATIBILITY_STATUS.INCOMPATIBLE,
            `Cooler supports ${coolerSockets.join(", ")} — does not list ${cpuSocket}.`,
            ["cooler", "cpu"]
          )
        );
      }
    }

    if (cabinet) {
      const coolerType = getSpec(cooler, "coolerType");
      if (coolerType === "Liquid AIO") {
        const radSize = getSpec(cooler, "radiatorSizeMm");
        const cabRads = getSpec(cabinet, "supportedRadiatorsMm");
        if (!hasValue(radSize) || !Array.isArray(cabRads)) {
          rules.push(
            rule(
              "radiator-size",
              "Radiator Size Compatibility",
              COMPATIBILITY_STATUS.UNAVAILABLE,
              "Radiator size or cabinet radiator mount support is unavailable.",
              ["cooler", "cabinet"]
            )
          );
        } else if (cabRads.includes(Number(radSize))) {
          rules.push(
            rule(
              "radiator-size",
              "Radiator Size Compatibility",
              COMPATIBILITY_STATUS.COMPATIBLE,
              `Cabinet supports ${radSize}mm liquid radiator mounting.`,
              ["cooler", "cabinet"]
            )
          );
        } else {
          rules.push(
            rule(
              "radiator-size",
              "Radiator Size Compatibility",
              COMPATIBILITY_STATUS.INCOMPATIBLE,
              `${radSize}mm radiator does not fit cabinet (supports ${cabRads.join("mm, ")}mm).`,
              ["cooler", "cabinet"]
            )
          );
        }
      } else {
        const coolerH = getSpec(cooler, "heightMm");
        const maxH = getSpec(cabinet, "maxCoolerHeightMm");
        if (!hasValue(coolerH) || !hasValue(maxH)) {
          rules.push(
            rule(
              "cooler-height",
              "CPU Cooler Height Clearance",
              COMPATIBILITY_STATUS.UNAVAILABLE,
              "Air cooler height or cabinet clearance specification is missing.",
              ["cooler", "cabinet"]
            )
          );
        } else if (Number(coolerH) <= Number(maxH)) {
          rules.push(
            rule(
              "cooler-height",
              "CPU Cooler Height Clearance",
              COMPATIBILITY_STATUS.COMPATIBLE,
              `Air cooler (${coolerH}mm) fits inside cabinet (${maxH}mm max).`,
              ["cooler", "cabinet"]
            )
          );
        } else {
          rules.push(
            rule(
              "cooler-height",
              "CPU Cooler Height Clearance",
              COMPATIBILITY_STATUS.INCOMPATIBLE,
              `Air cooler height (${coolerH}mm) exceeds cabinet clearance (${maxH}mm).`,
              ["cooler", "cabinet"]
            )
          );
        }
      }
    }
  }

  // 14. M.2 & SATA storage support + 15. Available storage connectors
  const drives = [
    primaryStorage ? { slot: "primaryStorage", item: primaryStorage } : null,
    secondaryStorage ? { slot: "secondaryStorage", item: secondaryStorage } : null,
  ].filter(Boolean);

  if (mobo && drives.length > 0) {
    const moboM2 = getSpec(mobo, "m2Slots");
    const moboSata = getSpec(mobo, "sataPorts");
    if (!hasValue(moboM2) || !hasValue(moboSata)) {
      rules.push(
        rule(
          "storage-connectors",
          "Storage Interface & Slot Availability",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Motherboard M.2 or SATA slot count is unavailable.",
          ["motherboard", ...drives.map((d) => d.slot)]
        )
      );
    } else {
      let usedM2 = 0;
      let usedSata = 0;
      let missingIface = false;
      for (const d of drives) {
        const iface = getSpec(d.item, "storageInterface");
        if (!hasValue(iface)) {
          missingIface = true;
        } else if (iface === "M.2 NVMe" || iface === "M.2 SATA") {
          usedM2 += 1;
        } else if (iface === "SATA") {
          usedSata += 1;
        }
      }

      if (missingIface) {
        rules.push(
          rule(
            "storage-connectors",
            "Storage Interface & Slot Availability",
            COMPATIBILITY_STATUS.UNAVAILABLE,
            "One or more selected drives are missing interface details (M.2 / SATA).",
            ["motherboard", ...drives.map((d) => d.slot)]
          )
        );
      } else if (usedM2 > Number(moboM2) || usedSata > Number(moboSata)) {
        rules.push(
          rule(
            "storage-connectors",
            "Storage Interface & Slot Availability",
            COMPATIBILITY_STATUS.INCOMPATIBLE,
            `Selected drives require ${usedM2} M.2 / ${usedSata} SATA connector(s), exceeding motherboard (${moboM2} M.2 / ${moboSata} SATA).`,
            ["motherboard", ...drives.map((d) => d.slot)]
          )
        );
      } else {
        rules.push(
          rule(
            "storage-connectors",
            "Storage Interface & Slot Availability",
            COMPATIBILITY_STATUS.COMPATIBLE,
            `Using ${usedM2}/${moboM2} M.2 slot(s) and ${usedSata}/${moboSata} SATA port(s).`,
            ["motherboard", ...drives.map((d) => d.slot)]
          )
        );
      }
    }
  }

  // 16. Integrated graphics availability when no dedicated GPU is selected
  if (cpu && !gpu) {
    const igpu = getSpec(cpu, "integratedGraphics");
    if (igpu === true) {
      rules.push(
        rule(
          "display-output",
          "Display Output (Integrated Graphics)",
          COMPATIBILITY_STATUS.COMPATIBLE,
          "Selected CPU includes integrated graphics for display output without a dedicated GPU.",
          ["cpu"]
        )
      );
    } else if (igpu === false) {
      rules.push(
        rule(
          "display-output",
          "Display Output (Dedicated GPU Required)",
          COMPATIBILITY_STATUS.INCOMPATIBLE,
          "Selected CPU has no integrated graphics. Add a dedicated graphics card to output video.",
          ["cpu", "gpu"]
        )
      );
    } else {
      rules.push(
        rule(
          "display-output",
          "Display Output (Integrated Graphics)",
          COMPATIBILITY_STATUS.UNAVAILABLE,
          "Integrated graphics availability is not specified for this CPU.",
          ["cpu", "gpu"]
        )
      );
    }
  }

  const missingRequiredSlots = REQUIRED_SLOT_KEYS.filter((k) => !build[k]);
  const isComplete = missingRequiredSlots.length === 0;

  let overallStatus = COMPATIBILITY_STATUS.COMPATIBLE;
  if (rules.some((r) => r.status === COMPATIBILITY_STATUS.INCOMPATIBLE)) {
    overallStatus = COMPATIBILITY_STATUS.INCOMPATIBLE;
  } else if (rules.some((r) => r.status === COMPATIBILITY_STATUS.UNAVAILABLE)) {
    overallStatus = COMPATIBILITY_STATUS.UNAVAILABLE;
  } else if (rules.some((r) => r.status === COMPATIBILITY_STATUS.WARNING)) {
    overallStatus = COMPATIBILITY_STATUS.WARNING;
  } else if (!isComplete) {
    overallStatus = COMPATIBILITY_STATUS.UNAVAILABLE;
  }

  const canAddToCart =
    isComplete && overallStatus !== COMPATIBILITY_STATUS.INCOMPATIBLE;

  return {
    overallStatus,
    isComplete,
    missingRequiredSlots,
    canAddToCart,
    rules,
    power,
  };
}
