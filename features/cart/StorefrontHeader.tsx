"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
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
        <nav aria-label="Navigasi utama" className="flex items-center gap-5">
          <Link
            href="/#produk"
            className="text-sm font-medium text-[#36424a] underline-offset-4 hover:text-[#175c9c] hover:underline"
          >
            Katalog
          </Link>
          <Link
            href="/cart"
            className="inline-flex min-h-10 items-center gap-2 border-b-2 border-[#175c9c] px-1 text-sm font-semibold text-[#175c9c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
            aria-label={`Keranjang, ${totalItems} item`}
          >
            <ShoppingBag aria-hidden="true" size={17} strokeWidth={1.8} />
            <span>Keranjang</span>
            <span className="min-w-5 border border-[#175c9c] px-1 text-center text-xs tabular-nums">
              {totalItems}
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
