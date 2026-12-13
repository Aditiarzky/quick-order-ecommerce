"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { CartSummary } from "@/features/cart/CartSummary";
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
      className="min-h-screen isolate bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-360 px-4 sm:px-8 lg:px-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-112 bg-linear-to-b from-[#175c9c]/10 via-[#175c9c]/4 to-transparent"
        />
        <section
          aria-labelledby="hero-heading"
          className="grid gap-6 py-8 sm:py-11 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10"
        >
          <div className="max-w-2xl">
            <h1
              id="hero-heading"
              className="mt-2 font-sans text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-[#1d252b] sm:text-4xl lg:text-[2.75rem]"
            >
              Pilih perangkat yang dibutuhkan.
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#59666c] sm:text-base">
              Tambahkan pilihan, atur jumlah langsung di kartu atau ringkasan
              pesanan, lalu lanjut ke checkout.
            </p>

            <ol className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#36424a]">
              <li className="flex items-center gap-2">
                <span className="font-semibold tabular-nums text-[#175c9c]">
                  01
                </span>
                Pilih produk
              </li>
              <li className="flex items-center gap-2">
                <span className="font-semibold tabular-nums text-[#175c9c]">
                  02
                </span>
                Atur jumlah
              </li>
              <li className="flex items-center gap-2">
                <span className="font-semibold tabular-nums text-[#175c9c]">
                  03
                </span>
                Checkout
              </li>
            </ol>
          </div>

          {!isPending && !isError && (
            <dl className="grid grid-cols-2 divide-x divide-[#d9dedb] border border-[#d9dedb] bg-white lg:min-w-[15rem]">
              <div className="px-4 py-3">
                <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[#59666c]">
                  Produk aktif
                </dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-[#1d252b]">
                  {catalog.length}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-[#59666c]">
                  Kategori
                </dt>
                <dd className="mt-1 text-xl font-bold tabular-nums text-[#1d252b]">
                  {categories.length}
                </dd>
              </div>
            </dl>
          )}
        </section>

        {storageError && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] border-l-4 bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {storageError}
          </p>
        )}

        <div className="grid gap-10 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-10">
          <section
            id="produk"
            aria-labelledby="catalog-heading"
            className="min-w-0"
          >
            <div className="space-y-4 border-b border-[#d9dedb] pb-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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

                <label className="relative block w-full sm:w-80 lg:w-96">
                  <span className="sr-only">Cari produk</span>
                  <Search
                    aria-hidden="true"
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#59666c]"
                  />
                  <Input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari nama, kategori, atau deskripsi"
                    className="h-11 border-[#b8c0bd] bg-white pl-9 pr-3 text-sm caret-[#175c9c] placeholder:text-[#626d72] focus-visible:border-[#175c9c]"
                  />
                </label>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="group"
                  aria-label="Filter kategori"
                  className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
                >
                  <button
                    type="button"
                    aria-pressed={category === null}
                    onClick={() => setCategory(null)}
                    className={`inline-flex min-h-9 shrink-0 items-center border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] ${
                      category === null
                        ? "border-[#175c9c] bg-[#175c9c] text-white"
                        : "border-[#b8c0bd] bg-white text-[#36424a] hover:border-[#175c9c] hover:text-[#175c9c]"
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
                        setCategory((current) =>
                          current === value ? null : value,
                        )
                      }
                      className={`inline-flex min-h-9 shrink-0 items-center border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c] ${
                        category === value
                          ? "border-[#175c9c] bg-[#175c9c] text-white"
                          : "border-[#b8c0bd] bg-white text-[#36424a] hover:border-[#175c9c] hover:text-[#175c9c]"
                      }`}
                    >
                      {value}
                    </button>
                  ))}
                </div>

                {!isPending && !isError && (
                  <div className="flex shrink-0 items-center gap-3 text-xs text-[#59666c]">
                    <span className="tabular-nums" aria-live="polite">
                      {visibleProducts.length} produk
                    </span>
                    {(search || category) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setCategory(null);
                        }}
                        className="font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {isPending ? (
              <div
                className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-2 2xl:grid-cols-3"
                aria-label="Memuat produk"
                aria-live="polite"
              >
                {Array.from({ length: 6 }, (_, index) => (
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
                className="my-7 flex flex-col items-start gap-4 border border-[#d9dedb] bg-white p-6"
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
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-2 2xl:grid-cols-3">
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    preload={index === 0}
                  />
                ))}
              </div>
            ) : (
              <div className="my-7 border border-dashed border-[#b8c0bd] px-6 py-14 text-center">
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

          <CartSummary />
        </div>
      </main>
      <footer className="border-t border-[#d9dedb] px-4 py-6 text-center text-xs text-[#59666c]">
        QuickOrder
      </footer>
    </div>
  );
}
