"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Cpu, ShoppingBag, User } from "lucide-react";
import { useStore } from "@/hooks/useStore";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, demoSession, setIsCartOpen } = useStore();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-outline-variant px-2 py-2 grid grid-cols-5"
    >
      <Link
        href="/"
        className={`flex flex-col items-center gap-0.5 ${
          pathname === "/" ? "text-on-surface" : "text-muted-text"
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="font-label text-label-sm">Home</span>
      </Link>
      <Link
        href="/shop"
        className={`flex flex-col items-center gap-0.5 ${
          pathname === "/shop" ? "text-on-surface" : "text-muted-text"
        }`}
      >
        <LayoutGrid className="w-5 h-5" />
        <span className="font-label text-label-sm">Categories</span>
      </Link>
      <Link
        href="/build-pc"
        className={`flex flex-col items-center gap-0.5 ${
          pathname === "/build-pc" ? "text-primary" : "text-on-surface"
        }`}
      >
        <Cpu className="w-5 h-5" />
        <span className="font-label text-label-sm">Build PC</span>
      </Link>
      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className="relative flex flex-col items-center gap-0.5 text-muted-text hover:text-on-surface"
      >
        <div className="relative">
          <ShoppingBag className="w-5 h-5" />
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary font-label text-[10px] leading-none flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          )}
        </div>
        <span className="font-label text-label-sm">Cart</span>
      </button>
      <Link
        href={demoSession ? "/account" : "/login"}
        className={`flex flex-col items-center gap-0.5 ${
          pathname.startsWith("/account") || pathname === "/login"
            ? "text-on-surface"
            : "text-muted-text hover:text-on-surface"
        }`}
      >
        <User className="w-5 h-5" />
        <span className="font-label text-label-sm">Account</span>
      </Link>
    </nav>
  );
}
