import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CloudinaryConfigurationError,
  getCloudinaryCredentials,
  isAllowedProductImagePublicId,
} from "@/lib/cloudinary-server";
import { getAdminAccess } from "@/lib/supabase/admin";

const deleteImageSchema = z.object({
  public_id: z.string().trim().min(1).max(255),
});

export async function POST(request: Request) {
  const access = await getAdminAccess();
  if (!access.user || !access.isAdmin) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const parsedBody = deleteImageSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json({ error: "Public ID gambar tidak valid." }, { status: 400 });
  }

  const { public_id: publicId } = parsedBody.data;
  if (!isAllowedProductImagePublicId(publicId)) {
    return NextResponse.json({ error: "Gambar berada di luar folder produk." }, { status: 400 });
  }

  let credentials;
  try {
    credentials = getCloudinaryCredentials();
  } catch (error) {
    if (!(error instanceof CloudinaryConfigurationError)) {
      throw error;
    }

    console.error("Cloudinary product image deletion is not configured.", error.message);
    return NextResponse.json(
      { error: "Konfigurasi penghapusan gambar belum lengkap." },
      { status: 503 },
    );
  }

  try {
    cloudinary.config({
      cloud_name: credentials.cloudName,
      api_key: credentials.apiKey,
      api_secret: credentials.apiSecret,
    });
    const result = await cloudinary.uploader.destroy(publicId, {
      invalidate: true,
    });

    if (result.result !== "ok" && result.result !== "not found") {
      console.error("Cloudinary did not delete the product image.", {
        publicId,
        result: result.result,
      });
      return NextResponse.json(
        { error: "Gambar belum dapat dihapus dari Cloudinary." },
        { status: 502 },
      );
    }

    return NextResponse.json({ deleted: result.result === "ok" });
  } catch (error) {
    console.error("Unable to delete a Cloudinary product image.", error);
    return NextResponse.json(
      { error: "Gambar belum dapat dihapus dari Cloudinary." },
      { status: 502 },
    );
  }
}
