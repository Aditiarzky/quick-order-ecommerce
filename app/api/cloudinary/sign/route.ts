import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import {
  CloudinaryConfigurationError,
  cloudinaryProductFolder,
  getCloudinaryCredentials,
} from "@/lib/cloudinary-server";
import { getAdminAccess } from "@/lib/supabase/admin";

export async function POST() {
  const access = await getAdminAccess();
  if (!access.user || !access.isAdmin) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }

  let credentials;
  try {
    credentials = getCloudinaryCredentials();
  } catch (error) {
    if (!(error instanceof CloudinaryConfigurationError)) {
      throw error;
    }

    console.error("Cloudinary product upload is not configured.", error.message);
    return NextResponse.json(
      { error: "Konfigurasi upload gambar belum lengkap." },
      { status: 503 },
    );
  }

  try {
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder: cloudinaryProductFolder },
      credentials.apiSecret,
    );

    return NextResponse.json({
      timestamp,
      folder: cloudinaryProductFolder,
      signature,
      apiKey: credentials.apiKey,
      cloudName: credentials.cloudName,
    });
  } catch (error) {
    console.error("Unable to sign a Cloudinary product upload.", error);
    return NextResponse.json(
      { error: "Tanda tangan upload gambar belum dapat dibuat." },
      { status: 500 },
    );
  }
}
