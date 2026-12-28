import { CatalogueSuspenseWrapper } from "@/components/products/CatalogueSuspenseWrapper";

export const metadata = {
  title: "Search Catalogue — NEHA ENTERPRISES V3",
  description:
    "Search demo electronics, appliances, brands and specifications across Neha Enterprises V3.",
};

export default function SearchPage() {
  return <CatalogueSuspenseWrapper mode="search" />;
}
