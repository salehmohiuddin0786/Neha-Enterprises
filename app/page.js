import { HeroSection } from "@/components/home/HeroSection";
import { CategoryExplorer } from "@/components/home/CategoryExplorer";
import { EditorialBento } from "@/components/home/EditorialBento";
import { TrendingProducts } from "@/components/home/TrendingProducts";
import { PcBuilderSection } from "@/components/home/PcBuilderSection";
import { AppliancesSection } from "@/components/home/AppliancesSection";
import { GamingSection } from "@/components/home/GamingSection";
import { RefurbishedSection } from "@/components/home/RefurbishedSection";
import { OffersSection } from "@/components/home/OffersSection";
import { BudgetSection } from "@/components/home/BudgetSection";
import { BrandsSection } from "@/components/home/BrandsSection";
import { BusinessSolutionsSection } from "@/components/home/BusinessSolutionsSection";
import { BenefitsSection } from "@/components/home/BenefitsSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <HeroSection />
      <CategoryExplorer />
      <EditorialBento />
      <TrendingProducts />
      <PcBuilderSection />
      <AppliancesSection />
      <GamingSection />
      <RefurbishedSection />
      <OffersSection />
      <BudgetSection />
      <BrandsSection />
      <BusinessSolutionsSection />
      <BenefitsSection />
      <NewsletterSection />
    </main>
  );
}
