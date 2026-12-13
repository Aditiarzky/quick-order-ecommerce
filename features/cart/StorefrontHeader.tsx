"use client";

import Link from "next/link";
import { ClipboardList, LayoutGrid, ShoppingBag } from "lucide-react";
import { useCart } from "@/features/cart/CartContext";
import { Logo } from "@/components/shared/Logo";

export function StorefrontHeader() {
  const { totalItems, isHydrated } = useCart();

  return (
    <header className="sticky top-0 z-20 border-b border-[#d9dedb] bg-[#fafaf8]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-360 items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <Logo />

        <nav
          aria-label="Navigasi utama"
          className="flex min-w-0 items-center gap-2 sm:gap-5"
        >
          <Link
            href="/#produk"
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap px-2 text-xs font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] sm:text-sm"
          >
            <LayoutGrid aria-hidden="true" size={16} strokeWidth={1.8} />
            <span>Katalog</span>
          </Link>

          <Link
            href="/my-orders"
            aria-label="Pesanan Saya"
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap px-2 text-xs font-medium text-[#36424a] underline-offset-4 transition-colors hover:text-[#175c9c] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] sm:text-sm"
          >
            <ClipboardList aria-hidden="true" size={16} strokeWidth={1.8} />
            <span className="sm:hidden">Pesanan</span>
            <span className="hidden sm:inline">Pesanan Saya</span>
          </Link>

          <Link
            href="/#ringkasan-pesanan"
            aria-label={`Ringkasan pesanan, ${isHydrated ? totalItems : 0} item`}
            className="hidden min-h-10 items-center gap-2 whitespace-nowrap border border-[#b8c0bd] bg-white px-3 text-xs font-semibold text-[#1d252b] transition-colors hover:border-[#175c9c] hover:text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] lg:inline-flex"
          >
            <ShoppingBag aria-hidden="true" size={16} strokeWidth={1.8} />
            <span>Keranjang</span>
            <span className="bg-[#175c9c] px-1.5 py-0.5 text-[0.7rem] font-bold tabular-nums text-white">
              {isHydrated ? totalItems : 0}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
