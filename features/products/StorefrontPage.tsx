"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { ProductCard } from "@/features/products/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { useCart } from "@/features/cart/CartContext";
import type { Product } from "@/types/domain";

const EMPTY_PRODUCTS: Product[] = [];

export function StorefrontPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const { data: products, isPending, isError, refetch } = useProducts();
  const { storageError } = useCart();
  const catalog = products ?? EMPTY_PRODUCTS;

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          catalog
            .map((product) => product.category?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((left, right) => left.localeCompare(right, "id")),
    [catalog],
  );

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
    return catalog.filter((product) => {
      const matchesCategory =
        !category || product.category?.trim() === category;
      const searchableText = [
        product.name,
        product.category ?? "",
        product.description ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("id-ID");

      return matchesCategory && searchableText.includes(normalizedSearch);
    });
  }, [catalog, category, search]);

  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
        <section className="grid gap-5 border-b border-[#d9dedb] py-9 sm:py-12 md:grid-cols-[1fr_auto] md:items-end">
          <div className="max-w-3xl">
            <h1 className="font-sans text-3xl font-semibold leading-tight tracking-[-0.035em] text-[#1d252b] sm:text-4xl lg:text-5xl">
              Pilih perangkat yang dibutuhkan.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#59666c] sm:text-base">
              Cek harga dan stok, lalu masukkan pilihan ke keranjang. Belanja
              tanpa perlu membuat akun.
            </p>
          </div>
          {!isPending && !isError && (
            <p className="text-sm font-medium tabular-nums text-[#59666c]">
              {catalog.length} produk aktif
            </p>
          )}
        </section>

        {storageError && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {storageError}
          </p>
        )}

        <section id="produk" aria-labelledby="catalog-heading" className="py-7 sm:py-9">
          <div className="flex flex-col gap-5 border-b border-[#d9dedb] pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2
                id="catalog-heading"
                className="text-xl font-semibold tracking-tight text-[#1d252b] sm:text-2xl"
              >
                Katalog produk
              </h2>
              <p className="mt-1 text-sm text-[#59666c]">
                Produk aktif dengan harga dan stok terkini.
              </p>
            </div>
            <div className="flex w-full flex-col gap-4 lg:max-w-2xl lg:items-end">
              <label className="relative block w-full lg:max-w-md">
                <span className="sr-only">Cari produk</span>
                <Search
                  aria-hidden="true"
                  size={17}
                  className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#59666c]"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari nama, kategori, atau deskripsi"
                  className="h-11 border-b-[#9aa4a2] pl-7 text-sm caret-[#175c9c] placeholder:text-[#626d72] focus-visible:border-b-[#175c9c]"
                />
              </label>
              <div
                aria-label="Filter kategori"
                className="flex w-full flex-wrap gap-2 lg:justify-end"
              >
                <button
                  type="button"
                  aria-pressed={category === null}
                  onClick={() => setCategory(null)}
                  className={`inline-flex min-h-11 items-center border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] ${
                    category === null
                      ? "border-[#175c9c] bg-[#175c9c] text-white"
                      : "border-[#b8c0bd] bg-transparent text-[#36424a] hover:border-[#175c9c] hover:text-[#175c9c]"
                  }`}
                >
                  Semua
                </button>
                {categories.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={category === value}
                    onClick={() =>
                      setCategory((current) => (current === value ? null : value))
                    }
                    className={`inline-flex min-h-11 items-center border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] ${
                      category === value
                        ? "border-[#175c9c] bg-[#175c9c] text-white"
                        : "border-[#b8c0bd] bg-transparent text-[#36424a] hover:border-[#175c9c] hover:text-[#175c9c]"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {isPending ? (
            <div
              className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:grid-cols-2 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8"
              aria-label="Memuat produk"
              aria-live="polite"
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="motion-safe:animate-pulse">
                  <div className="aspect-[4/3] bg-[#e8eae7]" />
                  <div className="mt-4 h-3 w-1/3 bg-[#e8eae7]" />
                  <div className="mt-3 h-4 w-4/5 bg-[#e8eae7]" />
                  <div className="mt-2 h-4 w-1/2 bg-[#e8eae7]" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-4 py-12"
            >
              <p className="text-sm text-[#59666c]">
                Katalog belum dapat dimuat. Periksa koneksi lalu coba lagi.
              </p>
              <Button
                type="button"
                onClick={() => void refetch()}
                className="bg-[#175c9c] text-white hover:bg-[#104a7d]"
              >
                Coba lagi
              </Button>
            </div>
          ) : visibleProducts.length > 0 ? (
            <>
              <p className="sr-only" aria-live="polite">
                Menampilkan {visibleProducts.length} produk.
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    preload={index === 0}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="py-14 text-center">
              <h3 className="text-lg font-semibold text-[#1d252b]">
                {catalog.length === 0
                  ? "Belum ada produk aktif"
                  : "Produk tidak ditemukan"}
              </h3>
              <p className="mt-2 text-sm text-[#59666c]">
                {catalog.length === 0
                  ? "Produk yang tersedia akan muncul di sini."
                  : "Coba kata kunci lain atau hapus filter kategori."}
              </p>
              {(search || category) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCategory(null);
                  }}
                  className="mt-5 border-[#175c9c] text-[#175c9c] hover:bg-[#eef4f8]"
                >
                  Hapus pencarian dan filter
                </Button>
              )}
            </div>
          )}
        </section>
      </main>
      <footer className="border-t border-[#d9dedb] px-4 py-6 text-center text-xs text-[#59666c]">
        QuickOrder
      </footer>
    </div>
  );
}
