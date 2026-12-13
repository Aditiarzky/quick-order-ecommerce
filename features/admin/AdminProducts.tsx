"use client";

import { useDeferredValue, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  PackageOpen,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { AdminProductForm } from "@/features/admin/AdminProductForm";
import {
  ProductHasOrdersError,
  useDeleteAdminProduct,
  useSetProductActive,
} from "@/hooks/useAdminProduct";
import { useAdminProducts } from "@/hooks/useAdminProducts";
import { cldUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import { ProductImage } from "@/features/products/ProductCard";
import type { Product } from "@/types/domain";

const pageSize = 10;
const countFormatter = new Intl.NumberFormat("id-ID");

const statusTabs: { value: "all" | "active" | "inactive"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

function getStockMeta(stock: number) {
  if (stock === 0) {
    return {
      label: "Habis",
      valueClass: "text-[#7b2f27]",
      hintClass: "text-[#7b2f27]",
    };
  }
  if (stock <= 5) {
    return {
      label: "Menipis",
      valueClass: "text-[#88531e]",
      hintClass: "text-[#88531e]",
    };
  }
  return {
    label: "Tersedia",
    valueClass: "text-[#1d252b]",
    hintClass: "text-[#59666c]",
  };
}

export function AdminProducts() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false);
  const [editorProductId, setEditorProductId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const productsQuery = useAdminProducts({
    search: deferredSearch,
    category: category ?? "",
    status,
    page,
    pageSize,
  });
  const deleteProduct = useDeleteAdminProduct();
  const setProductActive = useSetProductActive();

  const productCount = productsQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(productCount / pageSize));
  const hasActiveFilters =
    Boolean(deferredSearch) || category !== null || status !== "all";
  const firstProduct = productCount === 0 ? 0 : page * pageSize + 1;
  const lastProduct = Math.min((page + 1) * pageSize, productCount);
  const isLastPage = (page + 1) * pageSize >= productCount;
  const hasProducts = (productsQuery.data?.products.length ?? 0) > 0;

  async function toggleActive(product: Product, isActive: boolean) {
    try {
      await setProductActive.mutateAsync({
        productId: product.id,
        isActive,
      });
      const productLeavesFilteredList =
        (status === "active" && !isActive) ||
        (status === "inactive" && isActive);
      if (
        productLeavesFilteredList &&
        page > 0 &&
        productsQuery.data?.products.length === 1
      ) {
        setPage((current) => Math.max(0, current - 1));
      }
      toast.success(isActive ? "Produk diaktifkan." : "Produk dinonaktifkan.");
    } catch (error) {
      console.error("QuickOrder admin product status update failed.", error);
      toast.error("Status produk belum dapat diubah. Coba lagi.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    try {
      await deleteProduct.mutateAsync(deleteTarget);
      toast.success("Produk berhasil dihapus.");
      if (page > 0 && productsQuery.data?.products.length === 1) {
        setPage((current) => Math.max(0, current - 1));
      }
      setDeleteTarget(null);
      setDeleteBlocked(false);
    } catch (error) {
      if (error instanceof ProductHasOrdersError) {
        setDeleteBlocked(true);
        return;
      }

      console.error("QuickOrder admin product deletion failed.", error);
      toast.error("Produk belum dapat dihapus. Coba lagi.");
    }
  }

  async function deactivateInstead() {
    if (!deleteTarget) return;

    try {
      await setProductActive.mutateAsync({
        productId: deleteTarget.id,
        isActive: false,
      });
      toast.success("Produk dinonaktifkan; riwayat pesanan tetap tersimpan.");
      setDeleteTarget(null);
      setDeleteBlocked(false);
    } catch (error) {
      console.error(
        "QuickOrder product deactivation after delete conflict failed.",
        error,
      );
      toast.error("Produk belum dapat dinonaktifkan. Coba lagi.");
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory(null);
    setStatus("all");
    setPage(0);
  }

  return (
    <section aria-labelledby="products-heading">
      {/* ============ HEADER (matches OrdersTable) ============ */}
      <header className="flex flex-col gap-5 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1
              id="products-heading"
              className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
            >
              Produk
            </h1>
            {!productsQuery.isPending && !productsQuery.isError && (
              <span className="inline-flex items-center bg-[#f0f1ee] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#36424a]">
                {countFormatter.format(productCount)}
              </span>
            )}
            {productsQuery.isFetching && !productsQuery.isPending && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#59666c]">
                <span className="size-1.5 animate-pulse bg-[#175c9c]" />
                Memperbarui
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-[#59666c]">
            Kelola informasi katalog, stok, gambar, dan ketersediaan produk.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setEditorProductId(null);
            setIsEditorOpen(true);
          }}
          className="min-h-11 gap-2 rounded-none bg-[#175c9c] px-5 text-sm font-semibold text-white hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
        >
          <Plus aria-hidden="true" size={16} />
          Tambah produk
        </Button>
      </header>

      <div className="mt-10 border border-[#d9dedb] bg-white">
        {/* ============ FILTER BAR (matches OrdersTable) ============ */}
        <div className="border-b border-[#d9dedb] bg-[#f7f8f6] px-4 py-4 sm:px-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_minmax(12rem,0.7fr)_auto] lg:items-end">
            <label className="block min-w-0 text-sm font-medium text-[#36424a]">
              Cari produk
              <span className="relative mt-1 block">
                <Search
                  aria-hidden="true"
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#59666c]"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(0);
                  }}
                  placeholder="Contoh: Charger"
                  aria-label="Cari nama produk"
                  className="h-10 w-full border-[#b8c2bd] bg-white pl-9 pr-3 text-sm font-normal placeholder:text-[#8a949a] focus-visible:border-[#175c9c]"
                />
              </span>
            </label>

            <label className="block min-w-0 text-sm font-medium text-[#36424a]">
              Kategori
              <Select
                value={category === null ? "all" : `category:${category}`}
                onValueChange={(value) => {
                  if (value === "all") {
                    setCategory(null);
                    setPage(0);
                  } else if (value?.startsWith("category:")) {
                    setCategory(value.slice("category:".length));
                    setPage(0);
                  }
                }}
              >
                <SelectTrigger
                  aria-label="Filter kategori produk"
                  className="mt-1 h-10 w-full justify-between gap-2 border-[#b8c2bd] bg-white px-3 text-sm font-normal text-[#1d252b] transition-colors hover:border-[#175c9c] focus-visible:border-[#175c9c] data-[size=default]:h-10 data-[size=sm]:h-10"
                >
                  <SelectValue>{category ?? "Semua kategori"}</SelectValue>
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">Semua kategori</SelectItem>
                  {productsQuery.data?.categories.map((item) => (
                    <SelectItem key={item} value={`category:${item}`}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="h-10 w-full shrink-0 gap-1.5 rounded-none px-3 text-sm font-medium text-[#59666c] hover:bg-[#f0f1ee] hover:text-[#1d252b] disabled:opacity-40 sm:w-auto sm:justify-self-start lg:justify-self-auto"
            >
              <RotateCcw aria-hidden="true" size={16} />
              <span>Reset</span>
            </Button>
          </div>
        </div>

        {/* ============ STATUS TABS (matches OrdersTable) ============ */}
        <div className="border-b border-[#e5e9e6] bg-white px-4 py-2.5 sm:px-6">
          <div
            role="tablist"
            aria-label="Filter status produk"
            className="-mx-1 flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {statusTabs.map((tab) => {
              const isActive = status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(0);
                  }}
                  className={`shrink-0 border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "border-[#175c9c] bg-[#175c9c] text-white"
                      : "border-transparent text-[#59666c] hover:bg-[#f0f1ee] hover:text-[#1d252b]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ============ CONTENT ============ */}
        {productsQuery.isPending ? (
          <ProductsSkeleton />
        ) : productsQuery.isError ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <div>
              <h3 className="font-semibold text-[#7b2f27]">
                Produk belum dapat dimuat.
              </h3>
              <p className="mt-1 text-sm text-[#59666c]">
                Periksa koneksi atau akses admin, lalu coba lagi.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={productsQuery.isFetching}
              onClick={() => void productsQuery.refetch()}
              className="shrink-0 border-[#b65b4d] text-[#7b2f27] hover:bg-[#f8e6e2]"
            >
              {productsQuery.isFetching ? "Memuat..." : "Coba lagi"}
            </Button>
          </div>
        ) : !hasProducts ? (
          <div
            role="status"
            className="flex flex-col items-center justify-center px-4 py-12 text-center sm:px-6"
          >
            <div className="flex size-12 items-center justify-center bg-[#f0f1ee]">
              <PackageOpen
                aria-hidden="true"
                size={20}
                strokeWidth={1.4}
                className="text-[#59666c]"
              />
            </div>
            <h3 className="mt-4 font-semibold text-[#1d252b]">
              {hasActiveFilters ? "Produk tidak ditemukan" : "Belum ada produk"}
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#59666c]">
              {!hasActiveFilters
                ? "Tambahkan produk untuk mulai mengisi katalog."
                : "Coba ubah pencarian atau filter kategori dan status."}
            </p>
            {!hasActiveFilters ? (
              <Button
                type="button"
                onClick={() => {
                  setEditorProductId(null);
                  setIsEditorOpen(true);
                }}
                className="mt-4 min-h-10 gap-2 rounded-none bg-[#175c9c] px-4 text-sm font-semibold text-white hover:bg-[#104a7d]"
              >
                <Plus aria-hidden="true" size={16} />
                Tambah produk
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="mt-4 gap-1.5 border-[#d9dedb] text-[#36424a] hover:bg-[#f0f1ee]"
              >
                <RotateCcw aria-hidden="true" size={13} />
                Reset filter
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
              {productsQuery.data.products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isTogglePending={setProductActive.isPending}
                  onToggleActive={toggleActive}
                  onEdit={(target) => {
                    setEditorProductId(target.id);
                    setIsEditorOpen(true);
                  }}
                  onDelete={(target) => {
                    setDeleteTarget(target);
                    setDeleteBlocked(false);
                  }}
                />
              ))}
            </div>

            <div className="flex flex-col gap-3 border-t border-[#e5e9e6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p aria-live="polite" className="text-xs text-[#59666c]">
                Menampilkan{" "}
                <span className="font-semibold tabular-nums text-[#36424a]">
                  {countFormatter.format(firstProduct)}–
                  {countFormatter.format(lastProduct)}
                </span>{" "}
                dari{" "}
                <span className="font-semibold tabular-nums text-[#36424a]">
                  {countFormatter.format(productCount)}
                </span>{" "}
                produk
              </p>
              <nav
                aria-label="Navigasi halaman produk"
                className="flex items-center gap-1"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0 || productsQuery.isFetching}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="h-8 gap-1 px-2 text-xs"
                >
                  <ChevronLeft aria-hidden="true" size={14} />
                  <span className="hidden sm:inline">Sebelumnya</span>
                </Button>
                <span className="min-w-14 text-center text-xs tabular-nums text-[#36424a]">
                  <span className="font-semibold">{page + 1}</span>
                  <span className="text-[#8a949a]"> / {totalPages}</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLastPage || productsQuery.isFetching}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages - 1, current + 1))
                  }
                  className="h-8 gap-1 px-2 text-xs"
                >
                  <span className="hidden sm:inline">Berikutnya</span>
                  <ChevronRight aria-hidden="true" size={14} />
                </Button>
              </nav>
            </div>
          </>
        )}
      </div>

      {/* ============ DELETE DIALOG ============ */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (
            !open &&
            !deleteProduct.isPending &&
            !setProductActive.isPending
          ) {
            setDeleteTarget(null);
            setDeleteBlocked(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteBlocked
                ? "Produk memiliki riwayat pesanan"
                : "Hapus produk?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteBlocked
                ? "Produk sudah pernah dipesan, nonaktifkan saja. Riwayat dan snapshot pesanan akan tetap tersimpan."
                : `Produk “${deleteTarget?.name ?? ""}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleteProduct.isPending || setProductActive.isPending}
              onClick={() => {
                setDeleteTarget(null);
                setDeleteBlocked(false);
              }}
            >
              Kembali
            </AlertDialogCancel>
            {deleteBlocked ? (
              <Button
                type="button"
                disabled={
                  !deleteTarget?.is_active ||
                  deleteProduct.isPending ||
                  setProductActive.isPending
                }
                onClick={() => void deactivateInstead()}
                className="gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d]"
              >
                {setProductActive.isPending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    size={16}
                    className="animate-spin"
                  />
                ) : null}
                {deleteTarget?.is_active
                  ? "Nonaktifkan produk"
                  : "Produk sudah nonaktif"}
              </Button>
            ) : (
              <Button
                type="button"
                disabled={deleteProduct.isPending}
                onClick={() => void confirmDelete()}
                className="gap-2 bg-[#9b3d32] text-white hover:bg-[#7b2f27]"
              >
                {deleteProduct.isPending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    size={16}
                    className="animate-spin"
                  />
                ) : null}
                Hapus produk
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet
        open={isEditorOpen}
        onOpenChange={(open) => {
          setIsEditorOpen(open);
          if (!open) setEditorProductId(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto border-l border-[#d9dedb] bg-[#fafaf8] p-0 data-[side=right]:w-full data-[side=right]:max-w-none sm:data-[side=right]:max-w-2xl! lg:data-[side=right]:max-w-3xl!"
        >
          <SheetTitle className="sr-only">
            {editorProductId ? "Ubah produk" : "Tambah produk"}
          </SheetTitle>
          <SheetDescription className="sr-only">
            Formulir informasi produk, stok, gambar, dan ketersediaan.
          </SheetDescription>
          <AdminProductForm
            productId={editorProductId ?? undefined}
            embedded
            onClose={() => {
              setIsEditorOpen(false);
              setEditorProductId(null);
            }}
          />
        </SheetContent>
      </Sheet>
    </section>
  );
}

/* ==================== PRODUCT CARD ==================== */

function ProductCard({
  product,
  isTogglePending,
  onToggleActive,
  onEdit,
  onDelete,
}: {
  product: Product;
  isTogglePending: boolean;
  onToggleActive: (product: Product, isActive: boolean) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}) {
  const stock = getStockMeta(product.stock);

  return (
    <article className="flex flex-col border border-[#d9dedb] bg-white transition-colors hover:border-[#b8c0bd]">
      {/* Image + overlays */}
      <div className="relative aspect-square overflow-hidden bg-[#f0f1ee]">
        <ProductImage
          src={cldUrl(product.image_url, { w: 480, h: 480 })}
          alt={product.name}
          sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />

        {/* Status badge top-left */}
        <span
          className={`absolute left-2 top-2 inline-flex items-center border bg-white/95 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${
            product.is_active
              ? "border-[#3f6b51] text-[#31543f]"
              : "border-[#59666c] text-[#59666c]"
          }`}
        >
          {product.is_active ? "Aktif" : "Nonaktif"}
        </span>

        {/* Stock warning top-right */}
        {product.stock <= 5 && (
          <span
            className={`absolute right-2 top-2 inline-flex items-center border bg-white/95 px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${
              product.stock === 0
                ? "border-[#9b3d32] text-[#7b2f27]"
                : "border-[#c17a31] text-[#88531e]"
            }`}
          >
            {stock.label}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#1d252b]">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-[#59666c]">
          {product.category || "Tanpa kategori"}
        </p>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-base font-semibold tabular-nums text-[#1d252b]">
            {formatCurrency(product.price)}
          </span>
          <span
            className={`text-xs font-medium tabular-nums ${stock.valueClass}`}
          >
            Stok: {product.stock}
          </span>
        </div>

        {/* Status switch */}
        <div className="mt-3 flex items-center gap-2 border-t border-[#e5e9e6] pt-3">
          <Switch
            checked={product.is_active}
            disabled={isTogglePending}
            onCheckedChange={(checked) => onToggleActive(product, checked)}
            aria-label={
              product.is_active
                ? `Nonaktifkan ${product.name}`
                : `Aktifkan ${product.name}`
            }
          />
          <span
            className={
              product.is_active
                ? "text-xs font-medium text-[#31543f]"
                : "text-xs font-medium text-[#59666c]"
            }
          >
            {product.is_active ? "Aktif" : "Nonaktif"}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-3 flex gap-1.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onEdit(product)}
            className="h-8 flex-1 gap-1 rounded-none border-[#d9dedb] px-2 text-xs font-medium text-[#1d252b] hover:border-[#175c9c] hover:bg-[#f0f1ee] hover:text-[#175c9c]"
          >
            <Pencil aria-hidden="true" size={12} />
            Ubah
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDelete(product)}
            aria-label={`Hapus ${product.name}`}
            className="h-8 gap-1 px-2 text-xs font-medium text-[#9b3d32] hover:bg-[#fbf0ed] hover:text-[#7b2f27]"
          >
            <Trash2 aria-hidden="true" size={12} />
            Hapus
          </Button>
        </div>
      </div>
    </article>
  );
}

/* ==================== SKELETON ==================== */

function ProductsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat produk"
      className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="border border-[#e5e9e6] bg-white">
          <Skeleton className="aspect-square w-full bg-[#e6e9e6]" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-3 w-full bg-[#e6e9e6]" />
            <Skeleton className="h-3 w-2/3 bg-[#e6e9e6]" />
            <Skeleton className="h-4 w-24 bg-[#e6e9e6]" />
            <div className="flex gap-1.5 pt-2">
              <Skeleton className="h-8 flex-1 bg-[#e6e9e6]" />
              <Skeleton className="h-8 w-16 bg-[#e6e9e6]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
