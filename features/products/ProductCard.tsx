"use client";

import Image from "next/image";
import { useState } from "react";
import { Minus, PackageOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCart } from "@/features/cart/CartContext";
import { cldUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/types/domain";

export function ProductImage({
  src,
  alt,
  sizes,
  preload = false,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  preload?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-[#eeefec] text-[#7b8584]"
        role="img"
        aria-label={`${alt}, gambar tidak tersedia`}
      >
        <PackageOpen aria-hidden="true" size={34} strokeWidth={1.4} />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      className="object-contain p-3 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[1.025]"
      onError={() => setHasError(true)}
    />
  );
}

export function ProductCard({
  product,
  preload = false,
}: {
  product: Product;
  preload?: boolean;
}) {
  const { addItem, setQuantity, removeItem, items, isHydrated } = useCart();
  const quantityInCart =
    items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const isOutOfStock = product.stock < 1;
  const isAtStockLimit = quantityInCart >= product.stock;
  const isLowStock = !isOutOfStock && product.stock <= 5;

  function handleAdd() {
    const result = addItem(product);
    if (result === "added") {
      toast.success(`${product.name} ditambahkan ke keranjang.`);
    } else if (result === "at-limit") {
      toast.error("Jumlah di keranjang sudah mencapai stok yang tersedia.");
    } else {
      toast.error("Produk ini sedang tidak tersedia.");
    }
  }

  function commitQuantity(raw: string, input?: HTMLInputElement) {
    const parsed = Number(raw);
    if (!raw.trim() || !Number.isFinite(parsed)) {
      if (input) input.value = String(quantityInCart);
      return;
    }

    const next = Math.floor(parsed);
    if (next <= 0) {
      removeItem(product.id);
      return;
    }

    const clamped = Math.min(product.stock, next);
    if (next > product.stock) {
      toast.error(`Maksimal stok tersedia ${product.stock}.`);
    }
    setQuantity(product.id, clamped);
    if (input) input.value = String(clamped);
  }

  return (
    <Card
      className={`group flex h-full min-w-0 flex-col gap-0 overflow-hidden bg-white p-0 transition-colors ${
        quantityInCart > 0 ? "border-[#175c9c]" : "border-[#d9dedb]"
      }`}
    >
      <div className="relative aspect-4/3 overflow-hidden border-b border-[#e4e6e2] bg-white">
        <ProductImage
          key={product.image_url ?? "missing"}
          src={cldUrl(product.image_url, { w: 640, h: 480 })}
          alt={product.name}
          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 23vw"
          preload={preload}
        />
        {quantityInCart > 0 && (
          <span className="absolute top-2 right-2 bg-[#175c9c] px-2 py-0.5 text-[0.7rem] font-semibold tabular-nums text-white">
            {quantityInCart}×
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#59666c]">
          <span className="truncate">{product.category ?? "Produk"}</span>
          <span
            className={
              isOutOfStock
                ? "shrink-0 text-[#9b3d32]"
                : isLowStock
                  ? "shrink-0 text-[#9a5b13]"
                  : "shrink-0 text-[#3f6b51]"
            }
          >
            {isOutOfStock
              ? "Habis"
              : isLowStock
                ? `Sisa ${product.stock}`
                : `Stok ${product.stock}`}
          </span>
        </div>

        <div className="mt-2 flex flex-col gap-1">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#1d252b] sm:text-base">
            {product.name}
          </h3>
          {product.description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-[#59666c]">
              {product.description}
            </p>
          )}
        </div>

        <div className="mt-auto pt-4">
          <p className="text-base font-bold tabular-nums text-[#1d252b]">
            {formatCurrency(product.price)}
          </p>

          {isHydrated && quantityInCart > 0 && !isOutOfStock ? (
            <div className="mt-3 grid h-11 grid-cols-[2.75rem_1fr_2.75rem] items-center border border-[#175c9c] bg-white">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() =>
                  quantityInCart <= 1
                    ? removeItem(product.id)
                    : setQuantity(product.id, quantityInCart - 1)
                }
                aria-label={`Kurangi jumlah ${product.name}`}
                className="h-full w-full rounded-none text-[#175c9c] hover:bg-[#eef4f8] hover:text-[#104a7d]"
              >
                <Minus aria-hidden="true" size={16} />
              </Button>
              <Input
                key={`${product.id}-${quantityInCart}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={product.stock}
                step={1}
                defaultValue={quantityInCart}
                onBlur={(event) =>
                  commitQuantity(event.currentTarget.value, event.currentTarget)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
                aria-label={`Jumlah ${product.name}`}
                className="h-full rounded-none border-x border-y-0 border-[#d9dedb] px-1 text-center text-sm font-bold tabular-nums text-[#1d252b] focus-visible:border-[#175c9c]"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setQuantity(product.id, quantityInCart + 1)}
                disabled={isAtStockLimit}
                aria-label={`Tambah jumlah ${product.name}`}
                className="h-full w-full rounded-none text-[#175c9c] hover:bg-[#eef4f8] hover:text-[#104a7d] disabled:text-[#7b8584]"
              >
                <Plus aria-hidden="true" size={16} />
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              onClick={handleAdd}
              disabled={!isHydrated || isOutOfStock || isAtStockLimit}
              className="mt-3 min-h-11 w-full gap-2 border-[#175c9c] bg-[#175c9c] text-white transition-colors hover:bg-[#104a7d] disabled:border-[#c5cbc9] disabled:bg-[#e7e9e6] disabled:text-[#626c70]"
              aria-label={`Tambah ${product.name} ke keranjang`}
            >
              {!isOutOfStock && <Plus aria-hidden="true" size={15} />}
              {isOutOfStock ? "Stok habis" : "Tambah"}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
