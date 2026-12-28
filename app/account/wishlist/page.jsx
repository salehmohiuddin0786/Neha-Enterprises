import { AccountShell } from "@/components/account/AccountShell";
import { WishlistPageClient } from "@/components/wishlist/WishlistPageClient";
export const metadata = { title: "Account Wishlist | NEHA ENTERPRISES" };
export default function AccountWishlistPage() {
  return (
    <AccountShell title="Account Wishlist" subtitle="Synced live with the public wishlist page, drawer and header count.">
      <WishlistPageClient />
    </AccountShell>
  );
}
