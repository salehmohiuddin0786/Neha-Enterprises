/**
 * Pure configuration constants for the Neha Enterprises Custom PC Builder (/build-pc).
 * All budget presets are user selection ranges, NOT advertised product prices.
 */

export const PC_BUILD_MODES = [
  {
    id: "budget",
    label: "Budget PC",
    defaultBudget: 35000,
    summary: "Essential everyday computing with sensible value focus.",
  },
  {
    id: "office",
    label: "Office & Business PC",
    defaultBudget: 50000,
    summary: "Reliable multitasking, spreadsheets, browsing and video calls.",
  },
  {
    id: "student",
    label: "Student PC",
    defaultBudget: 45000,
    summary: "Coursework, coding, research and light entertainment.",
  },
  {
    id: "gaming",
    label: "Gaming PC",
    defaultBudget: 85000,
    summary: "High-framerate 1080p/1440p gaming with dedicated GPU clearance.",
  },
  {
    id: "pro-gaming",
    label: "Professional Gaming PC",
    defaultBudget: 150000,
    summary: "Competitive esports and 1440p/4K ultra refresh performance.",
  },
  {
    id: "creator",
    label: "Content Creator PC",
    defaultBudget: 135000,
    summary: "Photo editing, streaming, 3D rendering and fast NVMe scratch storage.",
  },
  {
    id: "video-editing",
    label: "Video Editing PC",
    defaultBudget: 165000,
    summary: "Multi-track 4K timelines, high RAM capacity and rapid storage.",
  },
  {
    id: "developer",
    label: "Developer Workstation",
    defaultBudget: 110000,
    summary: "Containers, local LLMs, compilation speed and multi-monitor output.",
  },
  {
    id: "workstation",
    label: "High-End Workstation",
    defaultBudget: 200000,
    summary: "Heavy compute, CAD, simulation and sustained thermal loads.",
  },
  {
    id: "custom",
    label: "Fully Custom PC",
    defaultBudget: 100000,
    summary: "Start from a blank slate with full manual component control.",
  },
];

// Budget presets are user selection ranges, NOT advertised product prices.
export const PC_BUDGET_PRESETS = [
  { id: "under-25k", label: "Under ₹25,000", min: 0, max: 25000, target: 25000 },
  { id: "25k-50k", label: "₹25,000–₹50,000", min: 25000, max: 50000, target: 50000 },
  { id: "50k-75k", label: "₹50,000–₹75,000", min: 50000, max: 75000, target: 75000 },
  { id: "75k-100k", label: "₹75,000–₹1,00,000", min: 75000, max: 100000, target: 100000 },
  { id: "100k-150k", label: "₹1,00,000–₹1,50,000", min: 100000, max: 150000, target: 150000 },
  { id: "above-150k", label: "Above ₹1,50,000", min: 150000, max: 500000, target: 200000 },
];

export const PC_COMPONENT_SLOTS = [
  {
    key: "cpu",
    label: "Processor",
    shortLabel: "CPU",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "processors",
    description: "Central processing unit that defines socket and platform generation.",
  },
  {
    key: "motherboard",
    label: "Motherboard",
    shortLabel: "Motherboard",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "motherboards",
    description: "Connects CPU, memory, GPU, storage and determines form factor.",
  },
  {
    key: "gpu",
    label: "Graphics Card",
    shortLabel: "GPU",
    required: false,
    categorySlug: "pc-components",
    subcategorySlug: "graphics-cards",
    description: "Optional if the selected CPU includes integrated graphics.",
  },
  {
    key: "ram",
    label: "RAM",
    shortLabel: "Memory",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "ram",
    description: "System memory matched by DDR generation, slots and capacity.",
  },
  {
    key: "primaryStorage",
    label: "Primary Storage",
    shortLabel: "Primary SSD/HDD",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "ssds-and-hdds",
    description: "Operating system and main application drive (NVMe M.2 or SATA).",
  },
  {
    key: "secondaryStorage",
    label: "Secondary Storage",
    shortLabel: "Secondary Drive",
    required: false,
    categorySlug: "pc-components",
    subcategorySlug: "ssds-and-hdds",
    description: "Optional extra SSD or HDD for games, archives and media.",
  },
  {
    key: "psu",
    label: "Power Supply",
    shortLabel: "PSU",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "power-supplies",
    description: "Supplies power with wattage headroom and required GPU/CPU connectors.",
  },
  {
    key: "cabinet",
    label: "Cabinet",
    shortLabel: "Case",
    required: true,
    categorySlug: "pc-components",
    subcategorySlug: "cabinets",
    description: "Chassis controlling motherboard form factor, GPU and cooler clearances.",
  },
  {
    key: "cooler",
    label: "CPU Cooler",
    shortLabel: "Cooler",
    required: false,
    categorySlug: "pc-components",
    subcategorySlug: "cooling-systems",
    description: "Air tower or liquid AIO matched by socket, height and radiator support.",
  },
  {
    key: "fans",
    label: "Cabinet Fans",
    shortLabel: "Case Fans",
    required: false,
    categorySlug: "pc-components",
    subcategorySlug: "cooling-systems",
    description: "Additional airflow fans for thermals and acoustic balance.",
  },
  {
    key: "monitor",
    label: "Monitor",
    shortLabel: "Monitor",
    required: false,
    categorySlug: "accessories",
    subcategorySlug: "monitors",
    description: "External display suited to resolution and refresh goals.",
  },
  {
    key: "keyboard",
    label: "Keyboard",
    shortLabel: "Keyboard",
    required: false,
    categorySlug: "accessories",
    subcategorySlug: "keyboards",
    description: "Wired or wireless keyboard for desk or gaming setups.",
  },
  {
    key: "mouse",
    label: "Mouse",
    shortLabel: "Mouse",
    required: false,
    categorySlug: "accessories",
    subcategorySlug: "mouse",
    description: "Precision optical mouse matched to workload.",
  },
  {
    key: "os",
    label: "Operating System",
    shortLabel: "OS",
    required: false,
    categorySlug: "accessories",
    subcategorySlug: null,
    description: "Optional OS licence choice for the workstation.",
  },
  {
    key: "accessories",
    label: "Additional Accessories",
    shortLabel: "Accessories",
    required: false,
    categorySlug: "accessories",
    subcategorySlug: null,
    description: "Optional extras such as UPS, capture card, Wi-Fi adapter or headset.",
  },
];

export const DEFAULT_POWER_ESTIMATION_CONFIG = {
  safetyMarginMultiplier: 1.25, // 25% headroom over estimated peak draw
  overheadWatts: 55, // Baseline estimate for motherboard, fans & USB peripherals when omitted
  roundUpToWatts: 50, // Round recommended PSU to nearest 50W increment
  warningHeadroomPercent: 15, // Warn when PSU headroom is below 15%
};

export const REQUIRED_SLOT_KEYS = PC_COMPONENT_SLOTS.filter((s) => s.required).map((s) => s.key);
