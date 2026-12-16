import { parseTotp } from "../core/totp";
import {
  parseOtpAuthMigration,
  type MigratedTotpAccount,
} from "../core/totp-migration";

export type QrDecodeResult =
  | { kind: "single"; uri: string; account: MigratedTotpAccount }
  | { kind: "migration"; accounts: MigratedTotpAccount[]; skipped: number };

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => {
  detect(image: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
};

async function detectWithBarcodeApi(
  bitmap: ImageBitmap,
): Promise<string | null> {
  const Detector = (
    globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
  ).BarcodeDetector;
  if (!Detector) return null;
  try {
    const detector = new Detector({ formats: ["qr_code"] });
    const results = await detector.detect(bitmap);
    for (const entry of results) {
      if (entry.rawValue) return entry.rawValue;
    }
  } catch {
    // Fall back to jsQR if native BarcodeDetector fails
  }
  return null;
}

function decodeCanvasRegion(
  decode: (
    data: Uint8ClampedArray,
    width: number,
    height: number,
    options?: {
      inversionAttempts?: "dontInvert" | "onlyInvert" | "attemptBoth";
    },
  ) => { data: string } | null,
  bitmap: ImageBitmap,
  width: number,
  height: number,
): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Image decoding is unavailable.");
  context.drawImage(bitmap, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const code = decode(pixels.data, pixels.width, pixels.height, {
    inversionAttempts: "attemptBoth",
  });
  pixels.data.fill(0);
  canvas.width = canvas.height = 0;
  return code?.data ?? null;
}

async function decodeBitmap(bitmap: ImageBitmap): Promise<string> {
  try {
    if (bitmap.width > 4096 || bitmap.height > 4096)
      throw new Error("QR image dimensions exceed 4096 pixels.");

    const nativeResult = await detectWithBarcodeApi(bitmap);
    if (nativeResult) return nativeResult;

    const { default: decode } = await import("jsqr");
    const full = decodeCanvasRegion(
      decode,
      bitmap,
      bitmap.width,
      bitmap.height,
    );
    if (full) return full;

    if (bitmap.width > 1200 || bitmap.height > 1200) {
      const scaledW = Math.round(bitmap.width / 2);
      const scaledH = Math.round(bitmap.height / 2);
      const scaled = decodeCanvasRegion(decode, bitmap, scaledW, scaledH);
      if (scaled) return scaled;
    }

    throw new Error(
      "No QR code found. Make sure the QR code is clearly visible and not covered, or use Import QR image.",
    );
  } finally {
    bitmap.close();
  }
}

export function interpretQrPayload(raw: string): QrDecodeResult {
  if (raw.startsWith("otpauth-migration://")) {
    const { accounts, skipped } = parseOtpAuthMigration(raw);
    if (!accounts.length) {
      throw new Error("No supported TOTP accounts found in migration QR.");
    }
    return { kind: "migration", accounts, skipped };
  }
  if (raw.startsWith("otpauth://")) {
    const parsed = parseTotp(raw);
    return {
      kind: "single",
      uri: raw,
      account: {
        title: parsed.issuer || parsed.label || "Authenticator",
        username: parsed.label || "",
        issuer: parsed.issuer || "",
        uri: raw,
      },
    };
  }
  throw new Error(
    "QR code found, but it is not a TOTP or Google Authenticator QR.",
  );
}

export async function readTotpQr(file: File): Promise<string> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Choose a PNG, JPEG, or WebP image up to 5 MiB.");
  const raw = await decodeBitmap(await createImageBitmap(file));
  if (!raw.startsWith("otpauth://"))
    throw new Error("No supported TOTP QR code found.");
  parseTotp(raw);
  return raw;
}

export async function readAnyTotpQr(file: File): Promise<QrDecodeResult> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Choose a PNG, JPEG, or WebP image up to 5 MiB.");
  const raw = await decodeBitmap(await createImageBitmap(file));
  return interpretQrPayload(raw);
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(",");
  if (comma < 0 || !dataUrl.startsWith("data:")) {
    throw new Error("Invalid captured image data.");
  }
  const meta = dataUrl.slice(5, comma);
  const mime = meta.split(";")[0] || "image/png";
  const base64 = dataUrl.slice(comma + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function decodeTotpQrDataUrl(
  dataUrl: string,
): Promise<QrDecodeResult> {
  const blob = dataUrlToBlob(dataUrl);
  const raw = await decodeBitmap(await createImageBitmap(blob));
  return interpretQrPayload(raw);
}
