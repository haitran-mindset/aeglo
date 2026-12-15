export type TotpConfig = {
  secret: string;
  algorithm: "SHA-1" | "SHA-256" | "SHA-512";
  digits: 6 | 8;
  period: number;
  issuer?: string;
  label?: string;
};
export function parseTotp(input: string): TotpConfig {
  let secret = input,
    algorithm: TotpConfig["algorithm"] = "SHA-1",
    digits: 6 | 8 = 6,
    period = 30,
    issuer: string | undefined,
    label: string | undefined;
  if (input.startsWith("otpauth://")) {
    const uri = new URL(input);
    if (uri.protocol !== "otpauth:" || uri.hostname !== "totp")
      throw new Error("Only TOTP URIs are supported.");
    secret = uri.searchParams.get("secret") ?? "";
    const rawPath = decodeURIComponent(uri.pathname.replace(/^\/+/, "")).trim();
    const paramIssuer = uri.searchParams.get("issuer")?.trim();
    if (rawPath.includes(":")) {
      const idx = rawPath.indexOf(":");
      const prefix = rawPath.slice(0, idx).trim();
      const rest = rawPath.slice(idx + 1).trim();
      issuer = paramIssuer || prefix || undefined;
      label = rest || rawPath;
    } else {
      issuer = paramIssuer || undefined;
      label = rawPath || undefined;
    }
    const algo = (uri.searchParams.get("algorithm") ?? "SHA1")
      .toUpperCase()
      .replace("-", "");
    if (!["SHA1", "SHA256", "SHA512"].includes(algo))
      throw new Error("Unsupported TOTP algorithm");
    algorithm =
      algo === "SHA1" ? "SHA-1" : algo === "SHA256" ? "SHA-256" : "SHA-512";
    const d = Number(uri.searchParams.get("digits") ?? 6);
    if (d !== 6 && d !== 8) throw new Error("TOTP requires 6 or 8 digits");
    digits = d;
    period = Number(uri.searchParams.get("period") ?? 30);
  }
  secret = secret.toUpperCase().replace(/\s/g, "").replace(/=+$/, "");
  if (
    !/^[A-Z2-7]{16,1024}$/.test(secret) ||
    !Number.isInteger(period) ||
    period < 15 ||
    period > 120
  )
    throw new Error("Invalid TOTP secret or period");
  return { secret, algorithm, digits, period, issuer, label };
}
export function buildOtpAuthUri(
  input: string,
  options?: { issuer?: string; label?: string },
): string {
  const config = parseTotp(input);
  const issuer = (options?.issuer ?? config.issuer ?? "").trim();
  const label = (options?.label ?? config.label ?? "Account").trim();
  const path =
    issuer && !label.startsWith(`${issuer}:`) ? `${issuer}:${label}` : label;
  const params = new URLSearchParams({
    secret: config.secret,
    algorithm: config.algorithm.replace("-", ""),
    digits: String(config.digits),
    period: String(config.period),
  });
  if (issuer) params.set("issuer", issuer);
  return `otpauth://totp/${encodeURIComponent(path)}?${params.toString()}`;
}
export function decodeBase32(value: string): Uint8Array<ArrayBuffer> {
  let bits = 0,
    buffer = 0;
  const result: number[] = [];
  for (const c of value) {
    const n = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c);
    if (n < 0) throw new Error("Invalid Base32");
    buffer = (buffer << 5) | n;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      result.push((buffer >>> bits) & 255);
    }
  }
  if (bits && (buffer & ((1 << bits) - 1)) !== 0)
    throw new Error("Non-canonical Base32");
  return Uint8Array.from(result);
}
export async function totp(
  input: string,
  time = Date.now(),
): Promise<{ code: string; remaining: number; period: number }> {
  const config = parseTotp(input),
    seconds = Math.floor(time / 1000);
  const counter = new Uint8Array(8);
  new DataView(counter.buffer).setBigUint64(
    0,
    BigInt(Math.floor(seconds / config.period)),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    decodeBase32(config.secret),
    { name: "HMAC", hash: config.algorithm },
    false,
    ["sign"],
  );
  const hash = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter));
  const offset = hash[hash.length - 1]! & 15;
  const binary = new DataView(hash.buffer).getUint32(offset) & 0x7fffffff;
  return {
    code: (binary % 10 ** config.digits)
      .toString()
      .padStart(config.digits, "0"),
    remaining: config.period - (seconds % config.period),
    period: config.period,
  };
}
