"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { WishlistDrawer } from "@/components/layout/WishlistDrawer";
import { CompareTray } from "@/components/layout/CompareTray";
import { QuickViewModal } from "@/components/products/QuickViewModal";

/**
 * Renders public storefront chrome everywhere except `/admin/*`,
 * allowing the ERP admin portal to use its own dedicated layout
 * while sharing the single `StoreProvider` underneath.
 */
export function StorefrontChrome({ children }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <AnnouncementBar />
      <SiteHeader />
      {children}
      <SiteFooter />
      <MobileBottomNav />
      <CartDrawer />
      <WishlistDrawer />
      <CompareTray />
      <QuickViewModal />
    </>
  );
}
