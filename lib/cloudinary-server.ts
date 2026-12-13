import "server-only";

export const cloudinaryProductFolder = "quickorder/products";
export const cloudinaryPaymentProofFolder = "quickorder/payment-proofs";
export const legacyProductImageFolder = "my-app-folder";

const allowedProductImageFolders = [
  cloudinaryProductFolder,
  legacyProductImageFolder,
];

export class CloudinaryConfigurationError extends Error {
  constructor(missingVariables: string[]) {
    super(`Missing Cloudinary configuration: ${missingVariables.join(", ")}`);
    this.name = "CloudinaryConfigurationError";
  }
}

export function getCloudinaryCredentials() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const missingVariables = [
    !cloudName && "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME",
    !apiKey && "NEXT_PUBLIC_CLOUDINARY_API_KEY",
    !apiSecret && "CLOUDINARY_API_SECRET",
  ].filter((value): value is string => Boolean(value));

  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudinaryConfigurationError(missingVariables);
  }

  return { cloudName, apiKey, apiSecret };
}

export function isAllowedProductImagePublicId(publicId: string) {
  if (publicId.includes("\\") || publicId.split("/").some((part) => part === "..")) {
    return false;
  }

  return allowedProductImageFolders.some((folder) =>
    publicId.startsWith(`${folder}/`),
  );
}
