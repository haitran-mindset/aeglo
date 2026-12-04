import { parseTotp } from "../core/totp";
export async function readTotpQr(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Choose a PNG, JPEG, or WebP image up to 5 MiB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width > 4096 || bitmap.height > 4096)
      throw new Error("QR image dimensions exceed 4096 pixels.");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Image decoding is unavailable.");
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const { default: decode } = await import("jsqr");
    const code = decode(pixels.data, pixels.width, pixels.height);
    pixels.data.fill(0);
    canvas.width = canvas.height = 0;
    if (!code || !code.data.startsWith("otpauth://"))
      throw new Error("No supported TOTP QR code found.");
    parseTotp(code.data);
    return code.data;
  } finally {
    bitmap.close();
  }
}
