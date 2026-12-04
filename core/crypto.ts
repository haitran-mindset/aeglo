import { argon2id } from "hash-wasm";
import {
  envelopeSchema,
  kdfSchema,
  vaultDataSchema,
  type Cipher,
  type Envelope,
  type Kdf,
  type VaultData,
} from "./schema";
const encoder = new TextEncoder();
export function toBase64(bytes: Uint8Array): string {
  let output = "";
  for (let start = 0; start < bytes.length; start += 8192)
    output += String.fromCharCode(...bytes.subarray(start, start + 8192));
  return btoa(output);
}
export function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
function aad(value: unknown): Uint8Array<ArrayBuffer> {
  return encoder.encode(JSON.stringify(value));
}
const keyContext = (e: Pick<Envelope, "id" | "kdf">) => [
  "aeglo",
  1,
  "vault-key",
  e.id,
  e.kdf.algorithm,
  e.kdf.version,
  e.kdf.memory,
  e.kdf.iterations,
  e.kdf.parallelism,
  e.kdf.salt,
];
const dataContext = (e: Pick<Envelope, "id" | "revision">) => [
  "aeglo",
  1,
  "vault-data",
  e.id,
  e.revision,
];
export async function deriveKey(
  password: string,
  parameters: Kdf,
): Promise<CryptoKey> {
  const kdf = kdfSchema.parse(parameters);
  const bytes = await argon2id({
    password,
    salt: fromBase64(kdf.salt),
    memorySize: kdf.memory,
    iterations: kdf.iterations,
    parallelism: kdf.parallelism,
    hashLength: 32,
    outputType: "binary",
  });
  try {
    return await crypto.subtle.importKey(
      "raw",
      new Uint8Array(bytes),
      "AES-GCM",
      false,
      ["encrypt", "decrypt"],
    );
  } finally {
    bytes.fill(0);
  }
}
export async function encrypt(
  key: CryptoKey,
  bytes: Uint8Array<ArrayBuffer>,
  context: unknown,
): Promise<Cipher> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad(context), tagLength: 128 },
    key,
    bytes,
  );
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) };
}
export async function decrypt(
  key: CryptoKey,
  cipher: Cipher,
  context: unknown,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(
    await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: fromBase64(cipher.iv),
        additionalData: aad(context),
        tagLength: 128,
      },
      key,
      fromBase64(cipher.ciphertext),
    ),
  );
}
export const MAX_PLAINTEXT_BYTES = 12 * 1024 * 1024;
function serializeVault(data: VaultData): Uint8Array<ArrayBuffer> {
  const bytes = encoder.encode(JSON.stringify(vaultDataSchema.parse(data)));
  if (bytes.byteLength > MAX_PLAINTEXT_BYTES)
    throw new Error(
      "Vault exceeds 12 MiB plaintext limit. Split data between vaults.",
    );
  return bytes;
}
function freshKdf(): Kdf {
  return {
    algorithm: "argon2id",
    version: 19,
    memory: 65536,
    iterations: 3,
    parallelism: 1,
    salt: toBase64(crypto.getRandomValues(new Uint8Array(16))),
  };
}
export function validateMasterPassword(password: string): void {
  if (
    password.length < 14 ||
    password.length > 1024 ||
    /^(.)\1+$/.test(password) ||
    ["passwordpassword", "12345678901234", "qwertyuiopasdfgh"].includes(
      password.toLowerCase(),
    )
  )
    throw new Error(
      "Use at least 14 characters and avoid common or repeated passwords.",
    );
}
export async function createEnvelope(
  password: string,
  data: VaultData,
): Promise<{ envelope: Envelope; key: CryptoKey }> {
  validateMasterPassword(password);
  const id = crypto.randomUUID(),
    kdf = freshKdf();
  const kek = await deriveKey(password, kdf);
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  try {
    const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
    const wrappedKey = await encrypt(kek, rawKey, keyContext({ id, kdf }));
    const envelope: Envelope = {
      format: "aeglo",
      version: 1,
      id,
      revision: 1,
      kdf,
      wrappedKey,
      data: await encrypt(
        key,
        serializeVault(data),
        dataContext({ id, revision: 1 }),
      ),
    };
    return { envelope, key };
  } finally {
    rawKey.fill(0);
  }
}
export async function unlockEnvelope(
  input: Envelope,
  password: string,
): Promise<{ key: CryptoKey; data: VaultData }> {
  const envelope = envelopeSchema.parse(input);
  const kek = await deriveKey(password, envelope.kdf);
  const rawKey = await decrypt(kek, envelope.wrappedKey, keyContext(envelope));
  try {
    const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
    const plaintext = await decrypt(key, envelope.data, dataContext(envelope));
    try {
      return {
        key,
        data: vaultDataSchema.parse(
          JSON.parse(new TextDecoder().decode(plaintext)),
        ),
      };
    } finally {
      plaintext.fill(0);
    }
  } finally {
    rawKey.fill(0);
  }
}
// Authenticate the persisted encrypted snapshot with the current vault key.
export async function authenticateVaultData(
  input: Envelope,
  key: CryptoKey,
): Promise<VaultData> {
  const envelope = envelopeSchema.parse(input);
  const plaintext = await decrypt(key, envelope.data, dataContext(envelope));
  try {
    return vaultDataSchema.parse(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext)),
    );
  } finally {
    plaintext.fill(0);
  }
}
export async function updateEnvelope(
  envelope: Envelope,
  key: CryptoKey,
  data: VaultData,
): Promise<Envelope> {
  const revision = envelope.revision + 1;
  return {
    ...envelope,
    revision,
    data: await encrypt(
      key,
      serializeVault(data),
      dataContext({ ...envelope, revision }),
    ),
  };
}
export async function rewrapEnvelope(
  envelope: Envelope,
  current: string,
  replacement: string,
): Promise<Envelope> {
  validateMasterPassword(replacement);
  // Authenticate the complete snapshot before changing its key wrapper.
  await unlockEnvelope(envelope, current);
  const oldKek = await deriveKey(current, envelope.kdf);
  const rawKey = await decrypt(
    oldKek,
    envelope.wrappedKey,
    keyContext(envelope),
  );
  const kdf = freshKdf();
  try {
    return {
      ...envelope,
      kdf,
      wrappedKey: await encrypt(
        await deriveKey(replacement, kdf),
        rawKey,
        keyContext({ ...envelope, kdf }),
      ),
    };
  } finally {
    rawKey.fill(0);
  }
}
