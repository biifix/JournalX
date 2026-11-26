// Rules for trade review images (kept in step with the "trade-images" storage bucket: 10 MB, these types).

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGES = 10;
export const IMAGE_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Why a file can't be uploaded, or null when it's fine. */
export function imageProblem(file: { type: string; size: number; name: string }): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name || "File"} isn't a PNG, JPEG, WebP or GIF image.`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name || "Image"} is over 10 MB.`;
  return null;
}
