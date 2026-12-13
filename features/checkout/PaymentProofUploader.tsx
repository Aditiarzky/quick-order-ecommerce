"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const signatureSchema = z.object({
  timestamp: z.number().int().positive(),
  folder: z.string().min(1),
  signature: z.string().min(1),
  apiKey: z.string().min(1),
  cloudName: z.string().min(1),
  allowedFormats: z.array(z.string().min(1)).min(1),
  maxFileSize: z.number().int().positive(),
});

const uploadSchema = z.object({ secure_url: z.string().url() });
const apiErrorSchema = z.object({ error: z.string() });
const cloudinaryErrorSchema = z.object({
  error: z.object({ message: z.string() }),
});
const allowedTypes = new Set(["image/jpeg", "image/png"]);
const maxFileSize = 5 * 1024 * 1024;

export function PaymentProofUploader({
  value,
  onChange,
  onUploadingChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange: (isUploading: boolean) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  function clearPreview() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  async function uploadFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);

    if (!allowedTypes.has(file.type)) {
      setUploadError("Pilih bukti pembayaran berformat JPG atau PNG.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > maxFileSize) {
      setUploadError("Ukuran bukti pembayaran maksimal 5 MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    clearPreview();
    const localUrl = URL.createObjectURL(file);
    objectUrlRef.current = localUrl;
    setPreviewUrl(localUrl);
    setIsUploading(true);
    onUploadingChange(true);

    try {
      const signatureResponse = await fetch(
        "/api/cloudinary/sign-payment-proof",
        {
          method: "POST",
        },
      );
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
      if (!signature.success)
        throw new Error("Respons tanda tangan upload tidak valid.");

      const formData = new FormData();
      formData.set("file", file);
      formData.set("api_key", signature.data.apiKey);
      formData.set("timestamp", String(signature.data.timestamp));
      formData.set("signature", signature.data.signature);
      formData.set("folder", signature.data.folder);
      formData.set("allowed_formats", signature.data.allowedFormats.join(","));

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
            : "Upload bukti pembayaran gagal.",
        );
      }

      const uploadedFile = uploadSchema.safeParse(uploadPayload);
      if (!uploadedFile.success)
        throw new Error("Respons bukti pembayaran tidak valid.");
      onChange(uploadedFile.data.secure_url);
      setPreviewUrl(uploadedFile.data.secure_url);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    } catch (error) {
      console.error("QuickOrder payment proof upload failed.", error);
      setUploadError(
        error instanceof Error
          ? error.message
          : "Upload bukti pembayaran gagal. Coba lagi.",
      );
      onChange(null);
      clearPreview();
      if (inputRef.current) inputRef.current.value = "";
    } finally {
      setIsUploading(false);
      onUploadingChange(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removeFile() {
    setUploadError(null);
    onChange(null);
    clearPreview();
    if (inputRef.current) inputRef.current.value = "";
  }

  const displayedPreview = previewUrl ?? value;

  return (
    <div className="space-y-2">
      <Label htmlFor="payment-proof">Bukti pembayaran</Label>
      <div className="border border-[#d9dedb] bg-[#f7f8f6] p-4">
        <p className="text-sm leading-6 text-[#59666c]">
          Unggah bukti transfer dalam format JPG atau PNG, maksimal 5 MB.
        </p>
        {displayedPreview && (
          <div className="mt-4 max-w-sm overflow-hidden border border-[#b8c0bd] bg-white">
            <img
              src={displayedPreview}
              alt="Pratinjau bukti pembayaran"
              className="max-h-56 w-full object-contain"
            />
          </div>
        )}
        <input
          ref={inputRef}
          id="payment-proof"
          type="file"
          accept="image/jpeg,image/png"
          disabled={isUploading}
          className="sr-only"
          onChange={(event) => void uploadFile(event.currentTarget.files?.[0])}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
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
            {isUploading
              ? "Mengunggah..."
              : displayedPreview
                ? "Ganti bukti"
                : "Pilih bukti"}
          </Button>
          {displayedPreview && (
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={removeFile}
            >
              <X aria-hidden="true" size={16} />
              Hapus bukti
            </Button>
          )}
        </div>
        {uploadError && (
          <p role="alert" className="mt-3 text-sm leading-5 text-[#7b2f27]">
            {uploadError}
          </p>
        )}
      </div>
    </div>
  );
}
