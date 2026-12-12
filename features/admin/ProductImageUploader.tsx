"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, PackageOpen, X } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const signatureSchema = z.object({
  timestamp: z.number().int().positive(),
  folder: z.string().min(1),
  signature: z.string().min(1),
  apiKey: z.string().min(1),
  cloudName: z.string().min(1),
});

const cloudinaryUploadSchema = z.object({
  secure_url: z.string().url(),
  public_id: z.string().min(1),
});

const apiErrorSchema = z.object({
  error: z.string(),
});

const cloudinaryErrorSchema = z.object({
  error: z.object({ message: z.string() }),
});

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxFileSize = 2 * 1024 * 1024;

export function ProductImageUploader({
  imageUrl,
  onChange,
  onUploadingChange,
  disabled,
}: {
  imageUrl: string | null;
  onChange: (image: { url: string; publicId: string } | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
  disabled: boolean;
}) {
  const [previewOverride, setPreviewOverride] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    },
    [],
  );

  function clearObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  async function handleFileChange(file: File | undefined) {
    if (!file) {
      return;
    }

    setUploadError(null);
    if (!allowedTypes.has(file.type)) {
      setUploadError("Pilih gambar berformat JPG, PNG, atau WebP.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }
    if (file.size > maxFileSize) {
      setUploadError("Ukuran gambar maksimal 2 MB.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    clearObjectUrl();
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;
    setPreviewOverride(localPreview);
    setIsUploading(true);
    onUploadingChange(true);

    try {
      const signatureResponse = await fetch("/api/cloudinary/sign", {
        method: "POST",
      });
      const signaturePayload: unknown = await signatureResponse
        .json()
        .catch(() => null);

      if (!signatureResponse.ok) {
        const apiError = apiErrorSchema.safeParse(signaturePayload);
        throw new Error(
          apiError.success
            ? apiError.data.error
            : "Layanan upload belum dapat digunakan.",
        );
      }

      const signature = signatureSchema.safeParse(signaturePayload);
      if (!signature.success) {
        throw new Error("Respons tanda tangan upload tidak valid.");
      }

      const formData = new FormData();
      formData.set("file", file);
      formData.set("api_key", signature.data.apiKey);
      formData.set("timestamp", String(signature.data.timestamp));
      formData.set("signature", signature.data.signature);
      formData.set("folder", signature.data.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.data.cloudName)}/image/upload`,
        { method: "POST", body: formData },
      );
      const uploadPayload: unknown = await uploadResponse
        .json()
        .catch(() => null);

      if (!uploadResponse.ok) {
        const cloudinaryError = cloudinaryErrorSchema.safeParse(uploadPayload);
        throw new Error(
          cloudinaryError.success
            ? cloudinaryError.data.error.message
            : "Upload gambar ke Cloudinary gagal.",
        );
      }

      const uploadedImage = cloudinaryUploadSchema.safeParse(uploadPayload);
      if (!uploadedImage.success) {
        throw new Error("Respons gambar dari Cloudinary tidak valid.");
      }

      onChange({
        url: uploadedImage.data.secure_url,
        publicId: uploadedImage.data.public_id,
      });
      setPreviewOverride(uploadedImage.data.secure_url);
      clearObjectUrl();
    } catch (error) {
      console.error("QuickOrder product image upload failed.", error);
      setUploadError(
        error instanceof Error
          ? error.message
          : "Upload gambar belum berhasil. Periksa koneksi lalu coba lagi.",
      );
      setPreviewOverride(null);
      clearObjectUrl();
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } finally {
      setIsUploading(false);
      onUploadingChange(false);
    }
  }

  function removeImage() {
    setUploadError(null);
    setPreviewOverride(null);
    onChange(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  const previewUrl = previewOverride ?? imageUrl;

  return (
    <div className="space-y-2">
      <Label htmlFor="product-image">Gambar produk</Label>
      <div className="grid gap-4 border-y border-[#d9dedb] bg-[#f7f8f6] p-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-center">
        <div className="relative aspect-[4/3] overflow-hidden bg-white">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="Pratinjau gambar produk"
              fill
              unoptimized
              loading="eager"
              sizes="(max-width: 640px) 100vw, 240px"
              className="object-contain p-3"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#59666c]">
              <PackageOpen aria-hidden="true" size={32} strokeWidth={1.4} />
            </div>
          )}
        </div>

        <div className="space-y-3">
          <p className="max-w-[48ch] text-sm leading-6 text-[#59666c]">
            JPG, PNG, atau WebP. Ukuran file maksimal 2 MB.
          </p>
          <input
            ref={inputRef}
            id="product-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled || isUploading}
            className="sr-only"
            onChange={(event) => {
              void handleFileChange(event.currentTarget.files?.[0]);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={disabled || isUploading}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? (
                <LoaderCircle
                  aria-hidden="true"
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <ImagePlus aria-hidden="true" size={16} />
              )}
              {isUploading ? "Mengunggah..." : "Pilih gambar"}
            </Button>
            {previewUrl && (
              <Button
                type="button"
                variant="outline"
                disabled={disabled || isUploading}
                onClick={removeImage}
              >
                <X aria-hidden="true" size={16} />
                Hapus gambar
              </Button>
            )}
          </div>
          {uploadError && (
            <p role="alert" className="text-sm leading-5 text-[#7b2f27]">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
