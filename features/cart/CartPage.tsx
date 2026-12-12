"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart } from "@/features/cart/CartContext";
import { StorefrontHeader } from "@/features/cart/StorefrontHeader";
import { ProductImage } from "@/features/products/ProductCard";
import { cldUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import type { CartItem } from "@/types/domain";

function CartLineItem({
  item,
  onSetQuantity,
  onRemove,
}: {
  item: CartItem;
  onSetQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <article className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 border-b border-[#d9dedb] py-5 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-6">
      <div className="relative aspect-square bg-white">
        <ProductImage
          key={item.imageUrl ?? "missing"}
          src={cldUrl(item.imageUrl, { w: 256, h: 256 })}
          alt={item.name}
          sizes="(max-width: 640px) 88px, 112px"
        />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#59666c]">
          {formatCurrency(item.price)} / item
        </p>
        <h2 className="mt-1 text-sm font-semibold leading-snug text-[#1d252b] sm:text-base">
          {item.name}
        </h2>
        <p className="mt-1 text-xs text-[#59666c]">
          Stok diketahui: {item.stock}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex h-9 items-center border border-[#b8c0bd]">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={() => onSetQuantity(item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label={`Kurangi jumlah ${item.name}`}
              className="h-8 w-8 text-[#1d252b]"
            >
              <Minus aria-hidden="true" size={14} />
            </Button>
            <Input
              key={`${item.productId}-${item.quantity}`}
              type="number"
              min={1}
              max={item.stock}
              step={1}
              defaultValue={item.quantity}
              onBlur={(event) => {
                const value = event.currentTarget.value;
                const parsed = Number(value);
                if (!value.trim() || !Number.isFinite(parsed)) {
                  event.currentTarget.value = String(item.quantity);
                  return;
                }

                const quantity = Math.max(
                  1,
                  Math.min(item.stock, Math.floor(parsed)),
                );
                onSetQuantity(quantity);
                event.currentTarget.value = String(quantity);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              aria-label={`Jumlah ${item.name}`}
              className="h-8 w-12 border-0 p-0 text-center text-sm font-semibold tabular-nums focus-visible:border-0"
            />
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={() => onSetQuantity(item.quantity + 1)}
              disabled={item.quantity >= item.stock}
              aria-label={`Tambah jumlah ${item.name}`}
              className="h-8 w-8 text-[#1d252b]"
            >
              <Plus aria-hidden="true" size={14} />
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="h-9 gap-1.5 px-2 text-[#8b3c32] hover:bg-[#f8eeeb] hover:text-[#8b3c32]"
          >
            <Trash2 aria-hidden="true" size={15} />
            Hapus
          </Button>
        </div>
      </div>
      <p className="col-start-2 text-right text-sm font-bold tabular-nums text-[#1d252b] sm:col-start-3 sm:row-start-1 sm:self-center">
        {formatCurrency(item.price * item.quantity)}
      </p>
    </article>
  );
}

export function CartPage() {
  const {
    items,
    totalItems,
    totalPrice,
    isHydrated,
    storageError,
    setQuantity,
    removeItem,
  } = useCart();

  return (
    <div
      data-storefront
      className="min-h-screen bg-[#fafaf8] text-[#1d252b]"
    >
      <StorefrontHeader />
      <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-12">
        <div className="border-b border-[#d9dedb] pb-5">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
            Keranjang
          </h1>
          <p className="mt-2 text-sm text-[#59666c]">
            Periksa pilihan dan jumlah sebelum melanjutkan.
          </p>
        </div>

        {storageError && (
          <p
            role="alert"
            className="mt-5 border border-[#c17a31] bg-[#fff9ed] px-4 py-3 text-sm text-[#583a1d]"
          >
            {storageError}
          </p>
        )}

        {!isHydrated ? (
          <p className="py-12 text-sm text-[#59666c]" aria-live="polite">
            Memuat keranjang...
          </p>
        ) : items.length === 0 ? (
          <section className="py-16">
            <h2 className="text-xl font-semibold">Keranjang masih kosong</h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-[#59666c]">
              Pilih produk dari katalog untuk mulai menyusun pesanan.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[#175c9c] px-5 text-sm font-semibold text-white hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
            >
              Lihat katalog <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </section>
        ) : (
          <div className="grid gap-10 pt-2 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14">
            <section aria-label="Daftar produk di keranjang">
              <p className="py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#59666c]">
                {totalItems} item dari {items.length} produk
              </p>
              {items.map((item) => (
                <CartLineItem
                  key={item.productId}
                  item={item}
                  onSetQuantity={(quantity) =>
                    setQuantity(item.productId, quantity)
                  }
                  onRemove={() => removeItem(item.productId)}
                />
              ))}
            </section>

            <aside className="h-fit border-t-2 border-[#1d252b] pt-4 lg:sticky lg:top-24">
              <h2 className="text-lg font-semibold">Ringkasan</h2>
              <div className="mt-5 flex justify-between gap-4 text-sm text-[#59666c]">
                <span>Subtotal produk</span>
                <span className="font-medium tabular-nums text-[#1d252b]">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#59666c]">
                Harga akhir dan ketersediaan akan divalidasi kembali saat
                checkout.
              </p>
              <Link
                href="/checkout"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 bg-[#175c9c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
              >
                Lanjut ke checkout
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link
                href="/"
                className="mt-4 inline-block text-sm font-medium text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d]"
              >
                Kembali ke katalog
              </Link>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
