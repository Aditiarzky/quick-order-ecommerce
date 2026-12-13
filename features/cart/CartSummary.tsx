"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/features/cart/CartContext";
import { ProductImage } from "@/features/products/ProductCard";
import { cldUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import type { CartItem } from "@/types/domain";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

function CartSummaryItem({ item }: { item: CartItem }) {
  const { setQuantity, removeItem } = useCart();

  function updateQuantity(value: string, input?: HTMLInputElement) {
    const parsed = Number(value);
    if (!value.trim() || !Number.isFinite(parsed)) {
      if (input) input.value = String(item.quantity);
      return;
    }

    const quantity = Math.max(1, Math.min(item.stock, Math.floor(parsed)));
    setQuantity(item.productId, quantity);
    if (input) input.value = String(quantity);
  }

  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-b border-[#d9dedb] py-4">
      <div className="relative row-span-2 aspect-square bg-white">
        <ProductImage
          key={item.imageUrl ?? "missing"}
          src={cldUrl(item.imageUrl, { w: 192, h: 192 })}
          alt={item.name}
          sizes="56px"
        />
      </div>
      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#1d252b]">
          {item.name}
        </h3>
        <p className="mt-1 text-xs tabular-nums text-[#59666c]">
          {item.quantity} × {formatCurrency(item.price)}
        </p>
        <p className="mt-1 text-sm font-semibold tabular-nums text-[#1d252b]">
          {formatCurrency(item.price * item.quantity)}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex h-9 items-center border border-[#b8c0bd]">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={() => setQuantity(item.productId, item.quantity - 1)}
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
            onBlur={(event) =>
              updateQuantity(event.currentTarget.value, event.currentTarget)
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            aria-label={`Jumlah ${item.name}`}
            className="h-8 w-10 border-0 p-0 text-center text-sm font-semibold tabular-nums focus-visible:border-0"
          />
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={() => setQuantity(item.productId, item.quantity + 1)}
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
          size="icon-sm"
          onClick={() => removeItem(item.productId)}
          aria-label={`Hapus ${item.name} dari keranjang`}
          className="text-[#8b3c32] hover:bg-[#f8eeeb] hover:text-[#8b3c32]"
        >
          <Trash2 aria-hidden="true" size={15} />
        </Button>
      </div>
    </li>
  );
}

function CartSummaryBody({
  compact = false,
  headingId,
}: {
  compact?: boolean;
  headingId: string;
}) {
  const { items, totalItems, totalPrice, isHydrated } = useCart();

  return (
    <Card className="flex max-h-[calc(100dvh-7rem)] w-full flex-col overflow-hidden py-4 px-6">
      <div className={compact ? "shrink-0 pr-10" : "shrink-0"}>
        <CardHeader className="flex flex-col md:flex-row w-full gap-1 px-0 pb-0">
          <CardTitle
            id={headingId}
            className="text-xl w-full font-semibold tracking-normal text-[#1d252b]"
          >
            Ringkasan pesanan
          </CardTitle>
          {!compact && isHydrated && (
            <CardDescription className="shrink-0 text-xs tabular-nums text-[#59666c]">
              {totalItems} item
            </CardDescription>
          )}
        </CardHeader>
        {compact ? (
          isHydrated && (
            <p className="mt-0.5 text-xs tabular-nums text-[#59666c]">
              {totalItems} item
            </p>
          )
        ) : (
          <p className="mt-1 text-xs text-[#59666c]">
            Atur jumlah item sebelum checkout.
          </p>
        )}
      </div>

      {!isHydrated ? (
        <p className="py-8 text-sm text-[#59666c]" aria-live="polite">
          Memuat keranjang...
        </p>
      ) : items.length === 0 ? (
        <div className="border-b border-[#d9dedb] py-6">
          <p className="text-sm font-medium text-[#1d252b]">
            Keranjang masih kosong
          </p>
          <p className="mt-1 text-xs leading-5 text-[#59666c]">
            Tambahkan produk dari katalog untuk mulai menyusun pesanan.
          </p>
          <a
            href="#produk"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#175c9c] underline underline-offset-4 hover:text-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
          >
            Lihat katalog <ArrowRight aria-hidden="true" size={15} />
          </a>
        </div>
      ) : (
        <>
          <ScrollArea className="mt-2 h-[min(50dvh,24rem)] w-full pr-3 lg:h-[min(50dvh,24rem)]">
            <ul className="divide-y-0">
              {items.map((item) => (
                <CartSummaryItem key={item.productId} item={item} />
              ))}
            </ul>
          </ScrollArea>
          <div className="shrink-0 pt-4">
            <div className="flex justify-between gap-4 text-sm">
              <span className="font-medium text-[#59666c]">
                Subtotal produk
              </span>
              <span className="font-semibold tabular-nums text-[#1d252b]">
                {formatCurrency(totalPrice)}
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#59666c]">
              Harga akhir dan ketersediaan akan divalidasi kembali saat
              checkout.
            </p>
            <Link
              href="/checkout"
              className="mt-5 flex min-h-12 items-center justify-center gap-2 bg-[#175c9c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
            >
              Lanjut ke checkout
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}

export function CartSummary() {
  const { totalItems } = useCart();

  return (
    <>
      <aside
        id="ringkasan-pesanan"
        aria-labelledby="order-summary-heading"
        className="hidden lg:sticky lg:top-24 lg:block lg:self-start"
      >
        <CartSummaryBody headingId="order-summary-heading" />
      </aside>

      <div className="lg:hidden">
        <Sheet>
          <SheetTrigger
            render={
              <Button
                type="button"
                aria-label={`Buka ringkasan pesanan, ${totalItems} item`}
                className="fixed right-4 bottom-4 z-40 h-14 min-w-14 rounded-full bg-[#175c9c] px-4 text-white shadow-lg shadow-[#1d252b]/20 transition-transform hover:bg-[#104a7d] active:scale-95"
              />
            }
          >
            <ShoppingBag aria-hidden="true" size={20} />
            <span className="sr-only">Ringkasan pesanan</span>
            <span className="min-w-6 border border-white/70 px-1 text-center text-xs font-bold tabular-nums">
              {totalItems}
            </span>
          </SheetTrigger>
          <SheetContent
            side="bottom"
            showCloseButton
            className="max-h-[calc(100dvh-1rem)] gap-0 border-x-0 border-b-0 p-0"
          >
            <SheetTitle id="mobile-order-summary-heading" className="sr-only">
              Ringkasan pesanan
            </SheetTitle>
            <SheetDescription className="sr-only">
              Daftar item di keranjang dan tombol menuju halaman checkout.
            </SheetDescription>
            <CartSummaryBody compact headingId="mobile-order-summary-title" />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
