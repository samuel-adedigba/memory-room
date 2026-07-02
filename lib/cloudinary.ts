import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Generates a short-lived signature for a direct, signed browser → Cloudinary
 * upload. The API secret never leaves the server. The folder is scoped to
 * the room's shareSlug so media stays organized and access-scoped.
 */
export function createUploadSignature(params: {
  folder: string;
  publicId: string;
  resourceType: "image" | "video";
}) {
  const timestamp = Math.round(Date.now() / 1000);

  const paramsToSign: Record<string, string | number> = {
    timestamp,
    folder: params.folder,
    public_id: params.publicId,
    // Automatic quality/format + eager thumbnail generation.
    eager: params.resourceType === "video"
      ? "c_fill,w_600,h_600,g_auto/q_auto,f_jpg"
      : "c_fill,w_600,h_600,g_auto/q_auto,f_auto",
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET as string
  );

  return {
    signature,
    timestamp,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    folder: params.folder,
    publicId: params.publicId,
    eager: paramsToSign.eager as string,
  };
}

export function buildOptimizedUrl(publicId: string, resourceType: "image" | "video") {
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    secure: true,
    quality: "auto",
    fetch_format: "auto",
  });
}

export function buildThumbnailUrl(publicId: string, resourceType: "image" | "video") {
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    secure: true,
    quality: "auto",
    fetch_format: resourceType === "video" ? "jpg" : "auto",
    crop: "fill",
    width: 500,
    height: 500,
    gravity: "auto",
  });
}

export async function destroyCloudinaryAsset(publicId: string, resourceType: "image" | "video") {
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

export default cloudinary;
