"use client";

import { useDeferredValue, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  PackageOpen,
  Plus,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ProductHasOrdersError,
  useDeleteAdminProduct,
  useSetProductActive,
} from "@/hooks/useAdminProduct";
import { useAdminProducts } from "@/hooks/useAdminProducts";
import { cldUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/types/domain";

const pageSize = 10;

export function AdminProducts() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const productsQuery = useAdminProducts(
    {
      search: deferredSearch,
      category: category ?? "",
      status,
      page,
      pageSize,
    },
  );
  const deleteProduct = useDeleteAdminProduct();
  const setProductActive = useSetProductActive();

  const productCount = productsQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(productCount / pageSize));
  const hasActiveFilters =
    Boolean(deferredSearch) || category !== null || status !== "all";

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
      toast.success(
        isActive ? "Produk diaktifkan." : "Produk dinonaktifkan.",
      );
    } catch (error) {
      console.error("QuickOrder admin product status update failed.", error);
      toast.error("Status produk belum dapat diubah. Coba lagi.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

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
    if (!deleteTarget) {
      return;
    }

    try {
      await setProductActive.mutateAsync({
        productId: deleteTarget.id,
        isActive: false,
      });
      toast.success("Produk dinonaktifkan; riwayat pesanan tetap tersimpan.");
      setDeleteTarget(null);
      setDeleteBlocked(false);
    } catch (error) {
      console.error("QuickOrder product deactivation after delete conflict failed.", error);
      toast.error("Produk belum dapat dinonaktifkan. Coba lagi.");
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory(null);
    setStatus("all");
    setPage(0);
  }

  const firstProduct =
    productCount === 0 ? 0 : page * pageSize + 1;
  const lastProduct = Math.min((page + 1) * pageSize, productCount);

  return (
    <section aria-labelledby="products-heading" className="mt-8">
      <div className="flex flex-col gap-5 border-b border-[#d9dedb] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="products-heading"
            className="text-3xl font-semibold tracking-[-0.035em]"
          >
            Produk
          </h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#59666c]">
            Kelola informasi katalog, stok, gambar, dan ketersediaan produk.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex min-h-11 items-center justify-center gap-2 bg-[#175c9c] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
        >
          <Plus aria-hidden="true" size={16} />
          Tambah produk
        </Link>
      </div>

      <div className="grid gap-3 border-b border-[#d9dedb] bg-[#f7f8f6] px-4 py-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-[minmax(14rem,1fr)_minmax(12rem,0.7fr)_minmax(11rem,0.6fr)_auto] lg:items-end">
        <label className="min-w-0 text-sm font-medium text-[#36424a]">
          Cari nama produk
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
              className="border-[#b8c2bd] bg-white pl-9 pr-3"
            />
          </span>
        </label>

        <label className="min-w-0 text-sm font-medium text-[#36424a]">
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
              className="mt-1 h-10 w-full border-[#b8c2bd] bg-white px-3"
            >
              <SelectValue>
                {category ?? "Semua kategori"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua kategori</SelectItem>
              {productsQuery.data?.categories.map((item) => (
                <SelectItem key={item} value={`category:${item}`}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        <label className="min-w-0 text-sm font-medium text-[#36424a]">
          Status
          <Select
            value={status}
            onValueChange={(value) => {
              if (value === "all" || value === "active" || value === "inactive") {
                setStatus(value);
                setPage(0);
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter status produk"
              className="mt-1 h-10 w-full border-[#b8c2bd] bg-white px-3"
            >
              <SelectValue>
                {status === "all"
                  ? "Semua status"
                  : status === "active"
                    ? "Aktif"
                    : "Nonaktif"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="inactive">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </label>

        <Button
          type="button"
          variant="outline"
          onClick={resetFilters}
          className="min-h-10 border-[#b8c2bd] bg-white"
        >
          Atur ulang
        </Button>
      </div>

      <div className="border-b border-[#d9dedb] bg-white">
        {productsQuery.isPending ? (
          <div className="space-y-3 p-4 sm:p-6" aria-label="Memuat produk">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : productsQuery.isError ? (
          <div className="px-4 py-10 text-center sm:px-6">
            <p className="text-base font-semibold">Produk belum dapat dimuat</p>
            <p role="alert" className="mt-2 text-sm text-[#7b2f27]">
              Periksa koneksi dan akses admin, lalu coba lagi.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void productsQuery.refetch()}
              className="mt-4"
            >
              Coba lagi
            </Button>
          </div>
        ) : productsQuery.data.products.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-12 text-center">
            <PackageOpen
              aria-hidden="true"
              size={30}
              strokeWidth={1.4}
              className="text-[#59666c]"
            />
            <p className="mt-3 font-semibold">
                {hasActiveFilters ? "Produk tidak ditemukan" : "Belum ada produk"}
            </p>
            <p className="mt-1 max-w-[48ch] text-sm leading-6 text-[#59666c]">
                {!hasActiveFilters
                ? "Tambahkan produk untuk mulai mengisi katalog."
                : "Coba ubah pencarian atau filter kategori dan status."}
            </p>
              {!hasActiveFilters ? (
              <Link
                href="/admin/products/new"
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 bg-[#175c9c] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#104a7d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
              >
                <Plus aria-hidden="true" size={16} />
                Tambah produk
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="mt-4"
              >
                Hapus filter
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="px-4 py-2 text-xs text-[#59666c] sm:hidden">
              Geser tabel ke samping untuk melihat semua kolom.
            </p>
            <Table>
              <TableHeader>
                <TableRow className="bg-[#f7f8f6] hover:bg-[#f7f8f6]">
                  <TableHead>Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Harga</TableHead>
                  <TableHead>Stok</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productsQuery.data.products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex min-w-[15rem] items-center gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden bg-[#f0f1ee]">
                          {product.image_url ? (
                            <Image
                              src={
                                cldUrl(product.image_url, { w: 112, h: 112 }) ??
                                product.image_url
                              }
                              alt=""
                              fill
                              sizes="56px"
                              className="object-contain p-1"
                            />
                          ) : (
                            <div
                              className="flex h-full items-center justify-center text-[#59666c]"
                              role="img"
                              aria-label={`${product.name}, gambar tidak tersedia`}
                            >
                              <PackageOpen aria-hidden="true" size={20} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[24ch] truncate font-semibold text-[#1d252b]">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs text-[#59666c]">
                            {product.stock === 0
                              ? "Habis"
                              : product.stock <= 5
                                ? "Stok menipis"
                                : `${product.stock} tersedia`}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-[#59666c]">
                      {product.category || "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatCurrency(product.price)}
                    </TableCell>
                    <TableCell className="tabular-nums">{product.stock}</TableCell>
                    <TableCell>
                      <div className="flex min-w-[7rem] items-center gap-2">
                        <Switch
                          checked={product.is_active}
                          disabled={setProductActive.isPending}
                          onCheckedChange={(checked) => {
                            void toggleActive(product, checked);
                          }}
                          aria-label={
                            product.is_active
                              ? `Nonaktifkan ${product.name}`
                              : `Aktifkan ${product.name}`
                          }
                        />
                        <span
                          className={
                            product.is_active
                              ? "text-sm font-medium text-[#31543f]"
                              : "text-sm font-medium text-[#59666c]"
                          }
                        >
                          {product.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="inline-flex h-9 items-center justify-center border border-[#b8c2bd] bg-white px-4 text-xs font-semibold tracking-widest text-[#1d252b] uppercase transition-colors hover:bg-[#f0f1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175c9c]"
                        >
                          Ubah
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setDeleteTarget(product);
                            setDeleteBlocked(false);
                          }}
                          aria-label={`Hapus ${product.name}`}
                        >
                          <Trash2 aria-hidden="true" size={14} />
                          Hapus
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex flex-col gap-3 border-t border-[#e5e9e6] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-sm text-[#59666c]" aria-live="polite">
                Menampilkan {firstProduct}–{lastProduct} dari {productCount}{" "}
                produk
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  <ArrowLeft aria-hidden="true" size={14} />
                  Sebelumnya
                </Button>
                <span className="min-w-16 text-center text-sm tabular-nums text-[#36424a]">
                  {page + 1} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages - 1, current + 1))
                  }
                >
                  Berikutnya
                  <ArrowRight aria-hidden="true" size={14} />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleteProduct.isPending && !setProductActive.isPending) {
            setDeleteTarget(null);
            setDeleteBlocked(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteBlocked ? "Produk memiliki riwayat pesanan" : "Hapus produk?"}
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
                className="bg-[#175c9c] text-white hover:bg-[#104a7d]"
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
                className="bg-[#9b3d32] text-white hover:bg-[#7b2f27]"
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
    </section>
  );
}
