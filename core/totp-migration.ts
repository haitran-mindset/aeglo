import { buildOtpAuthUri, decodeBase32, parseTotp } from "./totp";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export type MigratedTotpAccount = {
  title: string;
  username: string;
  issuer: string;
  uri: string;
};

export type MigrationParseResult = {
  accounts: MigratedTotpAccount[];
  skipped: number;
};

export function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let buffer = 0;
  let out = "";
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += BASE32_ALPHABET[(buffer >>> bits) & 31];
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(buffer << (5 - bits)) & 31];
  }
  return out;
}

function decodeBase64(input: string): Uint8Array {
  const normalized = input
    .trim()
    .replace(/ /g, "+")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

class ProtoReader {
  private pos = 0;
  constructor(private readonly data: Uint8Array) {}
  get done(): boolean {
    return this.pos >= this.data.length;
  }
  varint(): number {
    let result = 0;
    let shift = 0;
    while (this.pos < this.data.length) {
      const byte = this.data[this.pos++]!;
      result |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) return result >>> 0;
      shift += 7;
      if (shift > 35) throw new Error("Protobuf varint overflow.");
    }
    throw new Error("Unexpected end of protobuf data.");
  }
  bytes(): Uint8Array {
    const len = this.varint();
    if (this.pos + len > this.data.length) {
      throw new Error("Protobuf length out of bounds.");
    }
    const slice = this.data.subarray(this.pos, this.pos + len);
    this.pos += len;
    return slice;
  }
  skip(wireType: number): void {
    if (wireType === 0) {
      this.varint();
    } else if (wireType === 1) {
      if (this.pos + 8 > this.data.length)
        throw new Error("Protobuf 64-bit out of bounds.");
      this.pos += 8;
    } else if (wireType === 2) {
      this.bytes();
    } else if (wireType === 5) {
      if (this.pos + 4 > this.data.length)
        throw new Error("Protobuf 32-bit out of bounds.");
      this.pos += 4;
    } else {
      throw new Error("Unsupported protobuf wire type.");
    }
  }
}

function writeVarint(out: number[], value: number): void {
  let v = value >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
}

function writeTag(out: number[], field: number, wireType: number): void {
  writeVarint(out, (field << 3) | wireType);
}

function writeBytes(out: number[], field: number, data: Uint8Array): void {
  writeTag(out, field, 2);
  writeVarint(out, data.length);
  for (let i = 0; i < data.length; i++) out.push(data[i]!);
}

function writeString(out: number[], field: number, value: string): void {
  if (!value) return;
  writeBytes(out, field, new TextEncoder().encode(value));
}

function parseOtpParameters(raw: Uint8Array): MigratedTotpAccount | null {
  const reader = new ProtoReader(raw);
  const decoder = new TextDecoder();
  let secretBytes: Uint8Array | null = null;
  let name = "";
  let issuer = "";
  let algoCode = 1;
  let digitsCode = 1;
  let typeCode = 2;

  while (!reader.done) {
    const tag = reader.varint();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (field === 1 && wire === 2) secretBytes = reader.bytes();
    else if (field === 2 && wire === 2) name = decoder.decode(reader.bytes());
    else if (field === 3 && wire === 2) issuer = decoder.decode(reader.bytes());
    else if (field === 4 && wire === 0) algoCode = reader.varint();
    else if (field === 5 && wire === 0) digitsCode = reader.varint();
    else if (field === 6 && wire === 0) typeCode = reader.varint();
    else reader.skip(wire);
  }

  // Only TOTP (0=unspecified defaults to TOTP, 2=TOTP) and SHA1/SHA256/SHA512 are supported.
  if (
    (typeCode !== 0 && typeCode !== 2) ||
    algoCode === 4 ||
    !secretBytes?.length
  ) {
    return null;
  }

  const algorithm =
    algoCode === 2 ? "SHA-256" : algoCode === 3 ? "SHA-512" : "SHA-1";
  const digits = digitsCode === 2 ? 8 : 6;
  const secret = encodeBase32(secretBytes);

  let cleanIssuer = issuer.trim();
  let cleanUser = name.trim();
  if (cleanUser.includes(":")) {
    const idx = cleanUser.indexOf(":");
    const prefix = cleanUser.slice(0, idx).trim();
    const rest = cleanUser.slice(idx + 1).trim();
    if (!cleanIssuer && prefix) cleanIssuer = prefix;
    if (rest) cleanUser = rest;
  }

  try {
    const params = new URLSearchParams({
      secret,
      algorithm: algorithm.replace("-", ""),
      digits: String(digits),
      period: "30",
    });
    if (cleanIssuer) params.set("issuer", cleanIssuer);
    const label =
      cleanIssuer && cleanUser
        ? `${cleanIssuer}:${cleanUser}`
        : cleanUser || cleanIssuer || "Account";
    const uri = `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
    parseTotp(uri);
    return {
      title: cleanIssuer || cleanUser || "Imported TOTP",
      username: cleanUser,
      issuer: cleanIssuer,
      uri,
    };
  } catch {
    return null;
  }
}

export function parseOtpAuthMigration(uri: string): MigrationParseResult {
  const parsed = new URL(uri);
  if (
    parsed.protocol !== "otpauth-migration:" ||
    parsed.hostname !== "offline"
  ) {
    throw new Error("Unsupported Google Authenticator migration URI.");
  }
  const rawData = parsed.searchParams.get("data");
  if (!rawData) {
    throw new Error("Missing migration payload data.");
  }
  const bytes = decodeBase64(rawData);
  const reader = new ProtoReader(bytes);
  const accounts: MigratedTotpAccount[] = [];
  let skipped = 0;

  while (!reader.done) {
    const tag = reader.varint();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (field === 1 && wire === 2) {
      const account = parseOtpParameters(reader.bytes());
      if (account) accounts.push(account);
      else skipped++;
    } else {
      reader.skip(wire);
    }
  }
  if (!accounts.length && !skipped) {
    throw new Error("No accounts found in migration QR code.");
  }
  return { accounts, skipped };
}

export function buildOtpAuthMigrationBatches(
  items: { input: string; issuer?: string; label?: string }[],
  batchSize = 8,
): string[] {
  if (!items.length) return [];
  const chunks: (typeof items)[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    chunks.push(items.slice(i, i + batchSize));
  }
  const batchId = Math.floor(Math.random() * 0x7fffffff);
  return chunks.map((chunk, index) => {
    const payload: number[] = [];
    for (const entry of chunk) {
      const uri = buildOtpAuthUri(entry.input, {
        issuer: entry.issuer,
        label: entry.label,
      });
      const cfg = parseTotp(uri);
      const paramOut: number[] = [];
      writeBytes(paramOut, 1, decodeBase32(cfg.secret));
      const label = (entry.label ?? cfg.label ?? "Account").trim();
      const issuer = (entry.issuer ?? cfg.issuer ?? "").trim();
      writeString(
        paramOut,
        2,
        issuer && !label.startsWith(`${issuer}:`)
          ? `${issuer}:${label}`
          : label,
      );
      writeString(paramOut, 3, issuer);
      writeTag(paramOut, 4, 0);
      writeVarint(
        paramOut,
        cfg.algorithm === "SHA-256" ? 2 : cfg.algorithm === "SHA-512" ? 3 : 1,
      );
      writeTag(paramOut, 5, 0);
      writeVarint(paramOut, cfg.digits === 8 ? 2 : 1);
      writeTag(paramOut, 6, 0);
      writeVarint(paramOut, 2); // TOTP
      writeBytes(payload, 1, Uint8Array.from(paramOut));
    }
    writeTag(payload, 2, 0);
    writeVarint(payload, 1); // version = 1
    writeTag(payload, 3, 0);
    writeVarint(payload, chunks.length);
    writeTag(payload, 4, 0);
    writeVarint(payload, index);
    writeTag(payload, 5, 0);
    writeVarint(payload, batchId);
    const data = encodeBase64(Uint8Array.from(payload));
    return `otpauth-migration://offline?data=${encodeURIComponent(data)}`;
  });
}
