"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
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

type ProductFormInput = z.input<typeof productSchema>;

export function AdminProductForm({ productId }: { productId?: string }) {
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
    defaultValues: initialValues,
  });

  const stagedImagePublicIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(false);
  const isSavingRef = useRef(false);
  const isSavedRef = useRef(false);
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
    if (!currentRecord) {
      return false;
    }

    return (
      currentImageUrl !== currentRecord.image_url ||
      currentPublicId !== currentRecord.image_public_id
    );
  }, [currentImageUrl, currentPublicId, currentRecord]);

  useEffect(() => {
    if (!productId || !currentRecord || isDirty) {
      return;
    }

    reset({
      name: currentRecord.name,
      description: currentRecord.description ?? "",
      price: currentRecord.price,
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
      router.push("/admin/products");
      router.refresh();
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

  if (productId && productQuery.isPending) {
    return (
      <main className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12">
        <p className="text-sm text-[#59666c]" aria-live="polite">
          Memuat data produk...
        </p>
      </main>
    );
  }

  if (productId && productQuery.isError) {
    return (
      <main className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12">
        <div className="border-y border-[#d9dedb] py-8">
          <h1 className="text-2xl font-semibold tracking-tight">
            Produk belum dapat dimuat
          </h1>
          <p role="alert" className="mt-2 text-sm leading-6 text-[#7b2f27]">
            {productQuery.error.message}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={productQuery.isFetching}
            onClick={() => void productQuery.refetch()}
            className="mt-4 border-[#b65b4d] text-[#7b2f27] hover:bg-[#f8e6e2]"
          >
            {productQuery.isFetching ? "Memuat..." : "Coba lagi"}
          </Button>
          <Link
            href="/admin/products"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#175c9c] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Kembali ke produk
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1000px] px-4 py-8 sm:px-8 lg:px-12">
      <div className="border-b border-[#d9dedb] pb-6">
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#175c9c] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#175c9c]"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Semua produk
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-[-0.035em]">
          {pageTitle}
        </h1>
        <p className="mt-2 max-w-[65ch] text-sm leading-6 text-[#59666c]">
          Atur informasi, stok, gambar, dan ketersediaan produk di katalog.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleProductSubmit}
        className="mt-7 space-y-6"
      >
        {saveError && (
          <p
            role="alert"
            className="border border-[#b65b4d] bg-[#fbf0ed] px-4 py-3 text-sm text-[#7b2f27]"
          >
            {saveError}
          </p>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="product-name">Nama produk</Label>
            <Input
              id="product-name"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "product-name-error" : undefined}
              {...register("name")}
            />
            {errors.name?.message && (
              <p id="product-name-error" role="alert" className="text-sm text-[#9b3d32]">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="product-description">Deskripsi</Label>
            <Textarea
              id="product-description"
              rows={4}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "product-description-error" : undefined
              }
              {...register("description")}
            />
            <div className="flex justify-between gap-3 text-xs text-[#59666c]">
              {errors.description?.message ? (
                <p id="product-description-error" role="alert" className="text-[#9b3d32]">
                  {errors.description.message}
                </p>
              ) : (
                <span>Opsional, maksimal 500 karakter.</span>
              )}
              <span>{currentDescription?.length ?? 0}/500</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-price">Harga (Rp)</Label>
            <Input
              id="product-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              aria-invalid={Boolean(errors.price)}
              aria-describedby={errors.price ? "product-price-error" : undefined}
              {...register("price")}
            />
            {errors.price?.message && (
              <p id="product-price-error" role="alert" className="text-sm text-[#9b3d32]">
                {errors.price.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="product-stock">Stok</Label>
            <Input
              id="product-stock"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              aria-invalid={Boolean(errors.stock)}
              aria-describedby={errors.stock ? "product-stock-error" : undefined}
              {...register("stock")}
            />
            {errors.stock?.message && (
              <p id="product-stock-error" role="alert" className="text-sm text-[#9b3d32]">
                {errors.stock.message}
              </p>
            )}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="product-category">Kategori</Label>
            <Input
              id="product-category"
              autoComplete="off"
              placeholder="Contoh: Audio"
              aria-invalid={Boolean(errors.category)}
              {...register("category")}
            />
            {errors.category?.message && (
              <p role="alert" className="text-sm text-[#9b3d32]">
                {errors.category.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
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
            {imageIsChanged && previousImagePublicId && (
              <p className="mt-2 text-xs leading-5 text-[#59666c]">
                Gambar lama baru dihapus setelah perubahan produk berhasil
                disimpan.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-y border-[#d9dedb] py-4">
          <div>
            <Label htmlFor="product-active">Produk aktif</Label>
            <p className="mt-1 text-sm leading-5 text-[#59666c]">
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

        <div className="flex flex-col-reverse gap-3 border-t border-[#d9dedb] pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isPending || isImageUploading}
            onClick={() => router.push("/admin/products")}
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
            className="bg-[#175c9c] text-white hover:bg-[#104a7d]"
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
