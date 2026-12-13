import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import {
  CloudinaryConfigurationError,
  cloudinaryPaymentProofFolder,
  getCloudinaryCredentials,
} from "@/lib/cloudinary-server";

const allowedPaymentProofFormats = "jpg,png";
const maxPaymentProofSize = 5 * 1024 * 1024;

export async function POST() {
  let credentials;
  try {
    credentials = getCloudinaryCredentials();
  } catch (error) {
    if (!(error instanceof CloudinaryConfigurationError)) {
      throw error;
    }

    console.error("Cloudinary payment proof upload is not configured.", error.message);
    return NextResponse.json(
      { error: "Konfigurasi upload bukti pembayaran belum lengkap." },
      { status: 503 },
    );
  }

  try {
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      {
        allowed_formats: allowedPaymentProofFormats,
        folder: cloudinaryPaymentProofFolder,
        timestamp,
      },
      credentials.apiSecret,
    );

    return NextResponse.json({
      allowedFormats: ["jpg", "png"],
      maxFileSize: maxPaymentProofSize,
      timestamp,
      folder: cloudinaryPaymentProofFolder,
      signature,
      apiKey: credentials.apiKey,
      cloudName: credentials.cloudName,
    });
  } catch (error) {
    console.error("Unable to sign a payment proof upload.", error);
    return NextResponse.json(
      { error: "Tanda tangan upload bukti pembayaran belum dapat dibuat." },
      { status: 500 },
    );
  }
}
