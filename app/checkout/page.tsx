import Link from "next/link";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";

export default function CheckoutPlaceholder() {
  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[900px] px-4 py-12 sm:px-8 sm:py-16">
        <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
          Checkout belum tersedia
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[#59666c]">
          Proses checkout sedang disiapkan. Isi keranjang Anda tetap tersimpan;
          silakan kembali ke keranjang atau lanjut memilih produk.
        </p>
        <div className="mt-7 flex flex-wrap gap-4">
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center border-b-2 border-[#175c9c] px-1 text-sm font-semibold text-[#175c9c] hover:text-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
          >
            Kembali ke keranjang
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-[#36424a] underline underline-offset-4 hover:text-[#175c9c]"
          >
            Lanjut memilih produk
          </Link>
        </div>
      </main>
    </div>
  );
}
