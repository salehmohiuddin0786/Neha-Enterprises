import { CatalogueSuspenseWrapper } from "@/components/products/CatalogueSuspenseWrapper";

export const metadata = {
  title: "Shop All Products — NEHA ENTERPRISES V3",
  description:
    "Browse all Neha Enterprises V3 demo electronics and home appliances with filtering, sorting, grid/list toggle, quick view, and cart preview.",
};

export default function ShopPage() {
  return <CatalogueSuspenseWrapper mode="shop" />;
}
