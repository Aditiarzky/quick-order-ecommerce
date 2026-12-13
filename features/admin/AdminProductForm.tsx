"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Clipboard as ClipboardIcon,
  LoaderCircle,
  Save,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ProductImageUploader } from "@/features/admin/ProductImageUploader";
import {
  useAdminProduct,
  useCreateAdminProduct,
  useUpdateAdminProduct,
} from "@/hooks/useAdminProduct";
import {
  deleteCloudinaryImageBestEffort,
  getCloudinaryPublicId,
} from "@/lib/cloudinary";
import { productSchema } from "@/lib/validators";
import type { AdminProductValues } from "@/hooks/useAdminProducts";
import { startNavigationProgress } from "@/components/shared/NavigationProgress";
import { toast } from "sonner";

const initialValues: AdminProductValues = {
  name: "",
  description: "",
  price: 0,
  stock: 0,
  category: "",
  image_url: null,
  image_public_id: null,
  is_active: true,
};

const priceInputFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});

type ProductFormInput = z.input<typeof productSchema>;

export function AdminProductForm({
  productId,
  embedded = false,
  onClose,
}: {
  productId?: string;
  embedded?: boolean;
  onClose?: () => void;
}) {
  const router = useRouter();
  const productQuery = useAdminProduct(productId ?? null);
  const createProduct = useCreateAdminProduct();
  const updateProduct = useUpdateAdminProduct(productId ?? "");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const isPending = createProduct.isPending || updateProduct.isPending;
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProductFormInput, unknown, AdminProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      ...initialValues,
      price: String(initialValues.price),
    },
  });

  const stagedImagePublicIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(false);
  const isSavingRef = useRef(false);
  const isSavedRef = useRef(false);
  const imageSectionRef = useRef<HTMLDivElement>(null);
  const currentImageUrl = useWatch({ control, name: "image_url" }) ?? null;
  const currentPublicId =
    useWatch({ control, name: "image_public_id" }) ?? null;
  const currentDescription = useWatch({ control, name: "description" });
  const isActive = useWatch({ control, name: "is_active" });
  const pageTitle = productId ? "Ubah produk" : "Tambah produk";
  const currentRecord = productQuery.data;
  const previousImagePublicId =
    currentRecord?.image_public_id ??
    getCloudinaryPublicId(currentRecord?.image_url ?? null);
  const imageIsChanged = useMemo(() => {
    if (!currentRecord) return false;

    return (
      currentImageUrl !== currentRecord.image_url ||
      currentPublicId !== currentRecord.image_public_id
    );
  }, [currentImageUrl, currentPublicId, currentRecord]);

  useEffect(() => {
    if (!productId || !currentRecord || isDirty) return;

    reset({
      name: currentRecord.name,
      description: currentRecord.description ?? "",
      price: priceInputFormatter.format(currentRecord.price),
      stock: currentRecord.stock,
      category: currentRecord.category ?? "",
      image_url: currentRecord.image_url,
      image_public_id: currentRecord.image_public_id,
      is_active: currentRecord.is_active,
    });
  }, [currentRecord, isDirty, productId, reset]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      const stagedImagePublicId = stagedImagePublicIdRef.current;
      if (stagedImagePublicId && !isSavingRef.current && !isSavedRef.current) {
        stagedImagePublicIdRef.current = null;
        void deleteCloudinaryImageBestEffort(stagedImagePublicId);
      }
    };
  }, []);

  async function submitProduct(values: AdminProductValues) {
    setSaveError(null);
    if (isImageUploading) {
      setSaveError("Tunggu sampai gambar selesai diunggah sebelum menyimpan.");
      return;
    }

    const parsedValues = productSchema.safeParse({
      ...values,
      category: values.category?.trim() || undefined,
      description: values.description?.trim() || undefined,
      image_url: values.image_url || null,
      image_public_id: values.image_public_id || null,
    });

    if (!parsedValues.success) {
      setSaveError("Periksa kembali data produk.");
      return;
    }

    isSavingRef.current = true;
    try {
      if (productId) {
        await updateProduct.mutateAsync({
          values: parsedValues.data,
          previousImageUrl: currentRecord?.image_url ?? null,
          previousPublicId: currentRecord?.image_public_id ?? null,
        });
        toast.success("Perubahan produk berhasil disimpan.");
      } else {
        await createProduct.mutateAsync(parsedValues.data);
        toast.success("Produk berhasil ditambahkan.");
      }

      isSavedRef.current = true;
      stagedImagePublicIdRef.current = null;
      if (onClose) {
        onClose();
      } else {
        startNavigationProgress();
        router.push("/admin/products");
        router.refresh();
      }
    } catch (error) {
      console.error("QuickOrder admin product save failed.", error);
      setSaveError(
        "Produk belum dapat disimpan. Periksa koneksi dan coba lagi.",
      );
      if (!isMountedRef.current && stagedImagePublicIdRef.current) {
        const stagedImagePublicId = stagedImagePublicIdRef.current;
        stagedImagePublicIdRef.current = null;
        void deleteCloudinaryImageBestEffort(stagedImagePublicId);
      }
    } finally {
      isSavingRef.current = false;
    }
  }

  function handleProductSubmit(event: FormEvent<HTMLFormElement>) {
    isSavingRef.current = true;
    void handleSubmit(submitProduct)(event).finally(() => {
      isSavingRef.current = false;
    });
  }

  function handleFormPaste(event: ClipboardEvent<HTMLFormElement>) {
    if (isPending || isImageUploading) return;

    const items = event.clipboardData?.items;
    if (!items || items.length === 0) return;

    let imageFile: File | null = null;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        imageFile = item.getAsFile();
        if (imageFile) break;
      }
    }

    if (!imageFile) return;

    event.preventDefault();

    const fileInput =
      imageSectionRef.current?.querySelector<HTMLInputElement>(
        'input[type="file"]',
      );

    if (!fileInput) {
      toast.error(
        "Area unggah gambar belum siap. Coba unggah manual lewat tombol.",
      );
      return;
    }

    try {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(imageFile);
      fileInput.files = dataTransfer.files;
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      toast.success("Gambar dari clipboard diteruskan ke pengunggah.");
    } catch (error) {
      console.error("QuickOrder paste image failed.", error);
      toast.error("Gambar tidak dapat ditempel. Coba unggah manual.");
    }
  }

  if (productId && productQuery.isPending) {
    return (
      <main
        className={
          embedded
            ? "min-h-full px-5 pb-8 pt-6 sm:px-8"
            : "mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12"
        }
      >
        <div
          role="status"
          aria-live="polite"
          className="space-y-5 border-b border-[#d9dedb] pb-6"
        >
          <p className="text-sm text-[#59666c]">Memuat data produk...</p>
          <div className="h-4 w-48 animate-pulse bg-[#e6e9e6]" />
          <div className="h-3 w-64 animate-pulse bg-[#e6e9e6]" />
        </div>
      </main>
    );
  }

  if (productId && productQuery.isError) {
    return (
      <main
        className={
          embedded
            ? "min-h-full px-5 pb-8 pt-6 sm:px-8"
            : "mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12"
        }
      >
        <div
          role="alert"
          className="flex flex-col items-start gap-3 border border-[#b65b4d] bg-[#fbf0ed] px-4 py-5 text-[#7b2f27] sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <div>
            <h2 className="font-semibold">Produk belum dapat dimuat</h2>
            <p className="mt-1 text-sm text-[#59666c]">
              {productQuery.error.message}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={productQuery.isFetching}
              onClick={() => void productQuery.refetch()}
              className="border-[#b65b4d] bg-white text-[#7b2f27] hover:bg-[#f8e6e2]"
            >
              {productQuery.isFetching ? "Memuat..." : "Coba lagi"}
            </Button>
            <Link
              href="/admin/products"
              className="inline-flex h-9 items-center gap-1.5 border border-[#d9dedb] bg-white px-3 text-xs font-medium text-[#1d252b] hover:border-[#175c9c] hover:text-[#175c9c]"
            >
              <ArrowLeft aria-hidden="true" size={14} />
              Kembali
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className={
        embedded
          ? "min-h-full px-5 pb-8 pt-6 sm:px-8"
          : "mx-auto max-w-[900px] px-4 py-8 sm:px-8 lg:px-12"
      }
    >
      {/* ============ HEADER ============ */}
      <header className="border-b border-[#d9dedb] pb-6">
        {!embedded && (
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#175c9c] hover:text-[#10436f]"
          >
            <ArrowLeft aria-hidden="true" size={14} />
            Semua produk
          </Link>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#59666c]">
          Atur informasi, stok, gambar, dan ketersediaan produk di katalog.
        </p>
      </header>

      <form
        noValidate
        onSubmit={handleProductSubmit}
        onPaste={handleFormPaste}
        className="mt-6 space-y-5"
      >
        {saveError && (
          <p
            role="alert"
            className="border border-[#b65b4d] bg-[#fbf0ed] px-4 py-3 text-sm text-[#7b2f27]"
          >
            {saveError}
          </p>
        )}

        {/* ============ SECTION: INFORMASI PRODUK ============ */}
        <section
          aria-labelledby="product-info-heading"
          className="border border-[#d9dedb] bg-white"
        >
          <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
            <h2
              id="product-info-heading"
              className="text-sm font-semibold text-[#1d252b]"
            >
              Informasi produk
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Nama dan deskripsi yang tampil di katalog.
            </p>
          </header>
          <div className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">
            <div className="space-y-1.5">
              <Label htmlFor="product-name" className="text-xs font-semibold">
                Nama produk
              </Label>
              <Input
                id="product-name"
                autoComplete="off"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name ? "product-name-error" : undefined
                }
                {...register("name")}
              />
              {errors.name?.message && (
                <p
                  id="product-name-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Label
                  htmlFor="product-description"
                  className="text-xs font-semibold"
                >
                  Deskripsi
                </Label>
                <span className="text-[0.7rem] tabular-nums text-[#59666c]">
                  {currentDescription?.length ?? 0}/500
                </span>
              </div>
              <Textarea
                id="product-description"
                rows={4}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? "product-description-error"
                    : "product-description-hint"
                }
                {...register("description")}
              />
              {errors.description?.message ? (
                <p
                  id="product-description-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.description.message}
                </p>
              ) : (
                <p
                  id="product-description-hint"
                  className="text-[0.7rem] text-[#59666c]"
                >
                  Opsional, maksimal 500 karakter.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="product-category"
                className="text-xs font-semibold"
              >
                Kategori
              </Label>
              <Input
                id="product-category"
                autoComplete="off"
                placeholder="Contoh: Audio"
                aria-invalid={Boolean(errors.category)}
                {...register("category")}
              />
              {errors.category?.message && (
                <p role="alert" className="text-xs text-[#9b3d32]">
                  {errors.category.message}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ============ SECTION: HARGA & STOK ============ */}
        <section
          aria-labelledby="product-pricing-heading"
          className="border border-[#d9dedb] bg-white"
        >
          <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
            <h2
              id="product-pricing-heading"
              className="text-sm font-semibold text-[#1d252b]"
            >
              Harga dan stok
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Harga dalam Rupiah dan jumlah stok saat ini.
            </p>
          </header>
          <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:gap-5 sm:px-6 sm:py-5">
            <div className="space-y-1.5">
              <Label htmlFor="product-price" className="text-xs font-semibold">
                Harga (Rp)
              </Label>
              <Input
                id="product-price"
                type="text"
                inputMode="decimal"
                placeholder="Contoh: 1.200.000"
                aria-invalid={Boolean(errors.price)}
                aria-describedby={
                  errors.price ? "product-price-error" : undefined
                }
                {...register("price")}
              />
              {errors.price?.message && (
                <p
                  id="product-price-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.price.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-stock" className="text-xs font-semibold">
                Stok
              </Label>
              <Input
                id="product-stock"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                aria-invalid={Boolean(errors.stock)}
                aria-describedby={
                  errors.stock ? "product-stock-error" : undefined
                }
                {...register("stock")}
              />
              {errors.stock?.message && (
                <p
                  id="product-stock-error"
                  role="alert"
                  className="text-xs text-[#9b3d32]"
                >
                  {errors.stock.message}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ============ SECTION: GAMBAR ============ */}
        <section
          aria-labelledby="product-image-heading"
          className="border border-[#d9dedb] bg-white"
        >
          <header className="border-b border-[#e5e9e6] px-4 py-3 sm:px-6">
            <h2
              id="product-image-heading"
              className="text-sm font-semibold text-[#1d252b]"
            >
              Gambar produk
            </h2>
            <p className="mt-0.5 text-xs text-[#59666c]">
              Unggah, seret, atau tempel gambar dari clipboard.
            </p>
          </header>
          <div className="space-y-3 px-4 py-4 sm:px-6 sm:py-5">
            <div
              ref={imageSectionRef}
              className="rounded-none outline-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#175c9c]"
            >
              <ProductImageUploader
                key={`${productId ?? "new"}:${currentImageUrl ?? "empty-image"}`}
                imageUrl={currentImageUrl}
                disabled={isPending}
                onUploadingChange={setIsImageUploading}
                onChange={(image) => {
                  if (!isMountedRef.current) {
                    void deleteCloudinaryImageBestEffort(
                      image?.publicId ?? null,
                    );
                    return;
                  }

                  const stagedImagePublicId = stagedImagePublicIdRef.current;
                  if (
                    stagedImagePublicId &&
                    stagedImagePublicId !== image?.publicId
                  ) {
                    stagedImagePublicIdRef.current = null;
                    void deleteCloudinaryImageBestEffort(stagedImagePublicId);
                  }
                  if (
                    image?.publicId &&
                    image.publicId !== previousImagePublicId
                  ) {
                    stagedImagePublicIdRef.current = image.publicId;
                  }
                  setValue("image_url", image?.url ?? null, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                  setValue("image_public_id", image?.publicId ?? null, {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
              />
            </div>

            {/* Paste hint banner */}
            <div className="flex items-start gap-2 border border-[#e5e9e6] bg-[#f7f8f6] px-3 py-2 text-xs leading-5 text-[#59666c]">
              <ClipboardIcon
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-[#175c9c]"
              />
              <span>
                <strong className="font-semibold text-[#1d252b]">Tip:</strong>{" "}
                Salin gambar dari mana saja, lalu tempel di halaman ini dengan{" "}
                <kbd className="border border-[#d9dedb] bg-white px-1 py-0.5 font-mono text-[0.65rem] text-[#36424a]">
                  Ctrl
                </kbd>{" "}
                +{" "}
                <kbd className="border border-[#d9dedb] bg-white px-1 py-0.5 font-mono text-[0.65rem] text-[#36424a]">
                  V
                </kbd>{" "}
                (Windows) atau{" "}
                <kbd className="border border-[#d9dedb] bg-white px-1 py-0.5 font-mono text-[0.65rem] text-[#36424a]">
                  ⌘
                </kbd>{" "}
                +{" "}
                <kbd className="border border-[#d9dedb] bg-white px-1 py-0.5 font-mono text-[0.65rem] text-[#36424a]">
                  V
                </kbd>{" "}
                (Mac).
              </span>
            </div>

            {imageIsChanged && previousImagePublicId && (
              <p className="text-[0.7rem] leading-5 text-[#59666c]">
                Gambar lama baru dihapus setelah perubahan produk berhasil
                disimpan.
              </p>
            )}
          </div>
        </section>

        {/* ============ SECTION: STATUS ============ */}
        <section
          aria-labelledby="product-status-heading"
          className="border border-[#d9dedb] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
            <div>
              <h2
                id="product-status-heading"
                className="text-sm font-semibold text-[#1d252b]"
              >
                Produk aktif
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#59666c]">
                Produk nonaktif tidak terlihat di katalog.
              </p>
            </div>
            <Switch
              id="product-active"
              checked={isActive}
              disabled={isPending}
              onCheckedChange={(checked) =>
                setValue("is_active", checked, { shouldDirty: true })
              }
              aria-label="Status aktif produk"
            />
          </div>
        </section>

        {/* ============ FOOTER ACTIONS ============ */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#d9dedb] pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isPending || isImageUploading}
            onClick={() => {
              if (onClose) {
                onClose();
              } else {
                startNavigationProgress();
                router.push("/admin/products");
              }
            }}
            className="border-[#d9dedb] bg-white text-[#1d252b] hover:bg-[#f0f1ee]"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={
              isPending ||
              isImageUploading ||
              (Boolean(productId) && !currentRecord)
            }
            className="gap-2 bg-[#175c9c] text-white hover:bg-[#104a7d] disabled:bg-[#e7e9e6] disabled:text-[#626c70]"
          >
            {isPending ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
                />
                Menyimpan...
              </>
            ) : (
              <>
                <Save aria-hidden="true" size={16} />
                Simpan produk
              </>
            )}
          </Button>
        </div>
      </form>
    </main>
  );
}
