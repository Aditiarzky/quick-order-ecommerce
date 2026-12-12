"use client";

import Image from "next/image";
import { useState } from "react";
import { PackageOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  const { addItem, items, isHydrated } = useCart();
  const quantityInCart =
    items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const isOutOfStock = product.stock < 1;
  const isAtStockLimit = quantityInCart >= product.stock;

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

  return (
    <article className="group min-w-0 border-b border-[#d9dedb] pb-5">
      <div className="relative aspect-[4/3] overflow-hidden bg-white">
        <ProductImage
          key={product.image_url ?? "missing"}
          src={cldUrl(product.image_url, { w: 640, h: 480 })}
          alt={product.name}
          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 23vw"
          preload={preload}
        />
      </div>
      <div className="flex min-h-8 items-center justify-between gap-2 border-b border-[#e4e6e2] py-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#59666c]">
        <span className="truncate">{product.category ?? "Produk"}</span>
        <span
          className={
            isOutOfStock
              ? "shrink-0 text-[#9b3d32]"
              : "shrink-0 text-[#3f6b51]"
          }
        >
          {isOutOfStock ? "Habis" : `Stok ${product.stock}`}
        </span>
      </div>
      <div className="flex min-h-[6.25rem] flex-col gap-1 pt-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#1d252b] sm:text-base">
          {product.name}
        </h3>
        {product.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#59666c]">
            {product.description}
          </p>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <p className="text-base font-bold tabular-nums text-[#1d252b]">
          {formatCurrency(product.price)}
        </p>
        {quantityInCart > 0 && (
          <p className="text-xs tabular-nums text-[#59666c]">
            Di keranjang: {quantityInCart}
          </p>
        )}
      </div>
      <Button
        type="button"
        onClick={handleAdd}
        disabled={!isHydrated || isOutOfStock || isAtStockLimit}
        className="mt-4 min-h-11 w-full gap-2 border-[#175c9c] bg-[#175c9c] text-white transition-colors hover:bg-[#104a7d] disabled:border-[#c5cbc9] disabled:bg-[#e7e9e6] disabled:text-[#626c70]"
        aria-label={`Tambah ${product.name} ke keranjang`}
      >
        {!isOutOfStock && <Plus aria-hidden="true" size={15} />}
        {isOutOfStock
          ? "Stok habis"
          : isAtStockLimit
            ? "Maksimal di keranjang"
            : "Tambah"}
      </Button>
    </article>
  );
}
