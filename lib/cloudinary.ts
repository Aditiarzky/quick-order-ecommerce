const uploadMarker = "/image/upload/";

export function cldUrl(
  source: string | null,
  { w, h }: { w: number; h: number },
) {
  if (!source) {
    return null;
  }

  if (!Number.isInteger(w) || w < 1 || !Number.isInteger(h) || h < 1) {
    throw new RangeError("Cloudinary image dimensions must be positive integers.");
  }

  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return source;
  }

  if (url.hostname !== "res.cloudinary.com") {
    return source;
  }

  const markerIndex = url.pathname.indexOf(uploadMarker);
  if (markerIndex < 0) {
    return source;
  }

  const pathEnd = markerIndex + uploadMarker.length;
  const transformations = `f_auto,q_auto,c_fill,w_${w},h_${h}`;
  url.pathname = `${url.pathname.slice(0, pathEnd)}${transformations}/${url.pathname.slice(pathEnd)}`;

  return url.toString();
}

export function getCloudinaryPublicId(source: string | null) {
  if (!source) {
    return null;
  }

  try {
    const url = new URL(source);
    if (url.hostname !== "res.cloudinary.com") {
      return null;
    }

    const markerIndex = url.pathname.indexOf(uploadMarker);
    if (markerIndex < 0) {
      return null;
    }

    const pathEnd = markerIndex + uploadMarker.length;
    const path = decodeURIComponent(url.pathname.slice(pathEnd));
    const segments = path.split("/").filter(Boolean);
    if (segments[0]?.startsWith("v") && /^v\d+$/.test(segments[0])) {
      segments.shift();
    }

    if (segments.length === 0) {
      return null;
    }

    const lastSegment = segments[segments.length - 1];
    const extensionIndex = lastSegment.lastIndexOf(".");
    if (extensionIndex > 0) {
      segments[segments.length - 1] = lastSegment.slice(0, extensionIndex);
    }

    return segments.join("/");
  } catch {
    return null;
  }
}

export async function deleteCloudinaryImageBestEffort(publicId: string | null) {
  if (!publicId) {
    return;
  }

  try {
    const response = await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ public_id: publicId }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error("Cloudinary image cleanup failed.", {
        publicId,
        status: response.status,
      });
    }
  } catch (error) {
    console.error("Cloudinary image cleanup request failed.", {
      publicId,
      error,
    });
  }
}
