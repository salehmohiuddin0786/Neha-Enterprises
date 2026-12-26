export const PC_BUILDER_MODES = [
  {
    id: "gaming",
    label: "Gaming PC",
    previewTitle: "Gaming PC Preview",
    priceLabel: "₹1,64,990*",
    price: 164990,
  },
  {
    id: "office",
    label: "Office PC",
    previewTitle: "Office PC Preview",
    priceLabel: "₹58,990*",
    price: 58990,
  },
  {
    id: "creator",
    label: "Creator & Workstation PC",
    previewTitle: "Creator & Workstation PC Preview",
    priceLabel: "₹2,45,000*",
    price: 245000,
  },
];

export const PC_BUILDER_PARTS = [
  { label: "Processor", value: "Core Ultra 9" },
  { label: "Motherboard", value: "Z890 Wi-Fi 7" },
  { label: "Graphics Card", value: "RTX 5080" },
  { label: "RAM", value: "64GB DDR5" },
  { label: "Storage", value: "2TB Gen5" },
  { label: "Power Supply", value: "1000W Gold" },
  { label: "Cabinet", value: "Obsidian Glass" },
  { label: "Cooling", value: "360mm Liquid" },
];

export const PC_HOTSPOTS = [
  {
    id: 1,
    number: "1",
    message: "Hotspot: Graphics Card — RTX 5080 16GB (Sample)",
    className: "top-24 sm:top-28 left-1/3 bg-primary text-on-primary",
  },
  {
    id: 2,
    number: "2",
    message: "Hotspot: Liquid Cooling — 360mm AIO (Sample)",
    className: "top-12 sm:top-16 right-1/3 bg-secondary text-on-secondary",
  },
  {
    id: 3,
    number: "3",
    message: "Hotspot: Memory — 64GB DDR5 6400MHz (Sample)",
    className: "bottom-24 sm:bottom-28 right-1/4 bg-tertiary text-on-tertiary",
  },
];

export const GAMING_COLLECTION = [
  {
    title: "Pro Mechanical Peripherals",
    priceLabel: "From ₹6,990* Sample",
    image: "/images/products/keyboard-mouse.jpg",
    alt: "Mechanical Keyboard and Mouse",
  },
  {
    title: "RTX Series Graphics Cards",
    priceLabel: "From ₹54,990* Sample",
    image: "/images/products/gpu.jpg",
    alt: "Graphics Cards",
  },
  {
    title: "Prebuilt Gaming Towers",
    priceLabel: "From ₹1,19,990* Sample",
    image: "/images/stitch/stitch-01-874d5d72d38f.jpg",
    alt: "Gaming Desktops",
  },
  {
    title: "Spatial Gaming Headsets",
    priceLabel: "From ₹12,490* Sample",
    image: "/images/products/headphones.jpg",
    alt: "Gaming Headsets",
  },
];

export const REFURBISHED_CARDS = [
  {
    grade: "Grade A+",
    title: "Business Laptops",
    priceLabel: "₹34,990* Sample",
    badgeClass: "bg-fresh-lime text-on-fresh-lime",
  },
  {
    grade: "Grade A",
    title: "Student Laptops",
    priceLabel: "₹22,990* Sample",
    badgeClass: "bg-fresh-lime text-on-fresh-lime",
  },
  {
    grade: "Grade A",
    title: "Refurbished Desktops",
    priceLabel: "₹18,990* Sample",
    badgeClass: "bg-soft-lavender text-on-soft-lavender",
  },
  {
    grade: "Grade A+",
    title: "Pro Workstations",
    priceLabel: "₹64,990* Sample",
    badgeClass: "bg-soft-lavender text-on-soft-lavender",
  },
];

export const REFURBISHED_FILTERS = ["Brand", "Processor", "RAM", "Storage", "Price", "Condition"];

export const BUDGET_TIERS = [
  {
    range: "Under ₹10,000",
    subtitle: "Audio & Accessories →",
    href: "#trending-v3",
    bgClass: "bg-warm-cream text-on-warm-cream",
    subClass: "text-on-warm-cream",
  },
  {
    range: "₹10,000–₹25,000",
    subtitle: "Phones & Refurb →",
    href: "/shop",
    bgClass: "bg-soft-lavender text-on-soft-lavender",
    subClass: "text-on-soft-lavender",
  },
  {
    range: "₹25,000–₹50,000",
    subtitle: "Laptops & TVs →",
    href: "/shop",
    bgClass: "bg-fresh-lime text-on-fresh-lime",
    subClass: "text-on-fresh-lime",
  },
  {
    range: "₹50,000–₹1,00,000",
    subtitle: "Flagships & ACs →",
    href: "/shop",
    bgClass: "bg-soft-blue text-on-soft-blue",
    subClass: "text-on-soft-blue",
  },
  {
    range: "Above ₹1,00,000",
    subtitle: "Custom PCs & Pro →",
    href: "#pc-builder-v3",
    bgClass: "bg-deep-charcoal text-on-deep-charcoal",
    subClass: "text-tertiary",
  },
];

export const BENEFITS = [
  { label: "Product Authenticity", icon: "BadgeCheck" },
  { label: "Secure Payments", icon: "Lock" },
  { label: "Delivery Information", icon: "Truck" },
  { label: "Customer Support", icon: "Headphones" },
  { label: "Warranty Information", icon: "Shield" },
  { label: "Returns & Assistance", icon: "RefreshCw" },
];
