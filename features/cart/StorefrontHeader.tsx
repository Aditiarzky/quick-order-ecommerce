"use client";

import Link from "next/link";
import { ClipboardList, ShoppingBag } from "lucide-react";
import { useCart } from "@/features/cart/CartContext";

export function StorefrontHeader() {
  const { totalItems } = useCart();

  return (
    <header className="sticky top-0 z-20 border-b border-[#d9dedb] bg-[#fafaf8]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-[#1d252b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
        >
          QuickOrder
        </Link>
        <nav
          aria-label="Navigasi utama"
          className="flex min-w-0 items-center gap-1 sm:gap-5"
        >
          <Link
            href="/#produk"
            className="inline-flex min-h-11 items-center whitespace-nowrap px-1 text-xs font-medium text-[#36424a] underline-offset-4 hover:text-[#175c9c] hover:underline sm:text-sm"
          >
            Katalog
          </Link>
          <Link
            href="/my-orders"
            aria-label="Pesanan Saya"
            className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap text-xs font-medium text-[#36424a] underline-offset-4 hover:text-[#175c9c] hover:underline sm:gap-2 sm:text-sm"
          >
            <ClipboardList aria-hidden="true" size={16} strokeWidth={1.8} />
            <span className="sm:hidden">Pesanan</span>
            <span className="hidden sm:inline">Pesanan Saya</span>
          </Link>
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center gap-1 border-b-2 border-[#175c9c] px-1 text-xs font-semibold text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c] sm:gap-2 sm:text-sm"
            aria-label={`Keranjang, ${totalItems} item`}
          >
            <ShoppingBag aria-hidden="true" size={17} strokeWidth={1.8} />
            <span className="hidden min-[380px]:inline">Keranjang</span>
            <span className="min-w-5 border border-[#175c9c] px-1 text-center text-xs tabular-nums">
              {totalItems}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
