import { describe, it, expect } from "vitest";
import {
  MAX_PLAINTEXT_BYTES,
  createEnvelope,
  unlockEnvelope,
  rewrapEnvelope,
  updateEnvelope,
} from "../core/crypto";
import {
  preferencesSchema,
  itemSchema,
  parseBackup,
  type VaultData,
} from "../core/schema";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
import { defaultGenerator, generate, secureIndex } from "../core/generator";
import { matchesOrigin, auditItems } from "../core/security";
import { totp, parseTotp } from "../core/totp";
import { parseCsv, parseImport, exportCsv } from "../core/portability";
import { isTrustedView, requestSchema } from "../core/messages";
const password = "synthetic-test-master-42!";
const sample = () =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title: "Synthetic item",
    username: "test@example.invalid",
    password: "a-unique-generated-password",
    urls: ["https://example.invalid/login"],
    createdAt: 1,
    updatedAt: 1,
  });
const data = (): VaultData => ({
  version: 1,
  name: "Test vault",
  items: [sample()],
  preferences: preferencesSchema.parse({}),
});
const database = () => new VaultDatabase("test-" + crypto.randomUUID());
describe("cryptographic boundaries", () => {
  it("Argon2id wraps a random non-extractable AES key and decrypts authenticated data", async () => {
    const input = data();
    const { envelope, key } = await createEnvelope(password, input);
    expect(key.extractable).toBe(false);
    expect(envelope.kdf.memory).toBe(65536);
    expect(JSON.stringify(envelope)).not.toContain("test@example.invalid");
    expect((await unlockEnvelope(envelope, password)).data).toEqual(input);
  });
  it("rejects wrong passwords, tampered ciphertext, identity, revision and salt", async () => {
    const { envelope } = await createEnvelope(password, data());
    await expect(
      unlockEnvelope(envelope, "incorrect password"),
    ).rejects.toThrow();
    for (const change of [
      { id: crypto.randomUUID() },
      { revision: 2 },
      {
        data: {
          ...envelope.data,
          ciphertext: "AAAA" + envelope.data.ciphertext.slice(4),
        },
      },
      { kdf: { ...envelope.kdf, salt: "AAAAAAAAAAAAAAAAAAAAAA==" } },
    ])
      await expect(
        unlockEnvelope({ ...envelope, ...change }, password),
      ).rejects.toThrow();
  });
  it("rejects unbounded KDF and malicious format before processing", async () => {
    const { envelope } = await createEnvelope(password, data());
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...envelope,
          kdf: { ...envelope.kdf, memory: 2 ** 30 },
        }),
      ),
    ).toThrow();
    expect(() =>
      parseBackup(JSON.stringify({ ...envelope, version: 2 })),
    ).toThrow();
  });
  it("rejects oversized snapshots before persistence", async () => {
    const input = data();
    const item = input.items[0]!;
    input.items = Array.from({ length: 140 }, () => ({
      ...item,
      id: crypto.randomUUID(),
      notes: "x".repeat(100000),
    }));
    expect(JSON.stringify(input).length).toBeGreaterThan(MAX_PLAINTEXT_BYTES);
    await expect(createEnvelope(password, input)).rejects.toThrow("12 MiB");
  });
  it("uses fresh IVs on updates and password changes preserve ciphertext", async () => {
    const input = data(),
      { envelope, key } = await createEnvelope(password, input);
    const next = await updateEnvelope(envelope, key, input);
    expect(next.data.iv).not.toBe(envelope.data.iv);
    const rewrapped = await rewrapEnvelope(
      next,
      password,
      "replacement-master-password!",
    );
    expect(rewrapped.data).toEqual(next.data);
    expect(
      (await unlockEnvelope(rewrapped, "replacement-master-password!")).data,
    ).toEqual(input);
    await expect(unlockEnvelope(rewrapped, password)).rejects.toThrow();
  });
});
describe("vault integration", () => {
  it("persists encrypted CRUD; favorites, trash, restore and permanent deletion preserve state", async () => {
    const db = database(),
      s = new VaultService(db);
    await s.create("Personal", password);
    const item = sample();
    await s.saveItem(item);
    await s.bulk([item.id], "favorite");
    expect((await s.snapshot()).data?.items[0]?.favorite).toBe(true);
    await s.bulk([item.id], "trash");
    await s.bulk([item.id], "restore");
    expect((await s.snapshot()).data?.items[0]?.status).toBe("active");
    await expect(s.bulk([item.id], "delete")).rejects.toThrow();
    await s.bulk([item.id], "trash");
    await s.bulk([item.id], "delete", password);
    expect((await s.snapshot()).data?.items).toHaveLength(0);
    db.close();
  });
  it("locks on expiry/restart, rejects locked operations and throttles failed unlock", async () => {
    let now = 1000;
    const db = database(),
      s = new VaultService(db, () => now);
    await s.create("Personal", password);
    const id = (await s.snapshot()).activeId!;
    now += 600001;
    expect((await s.snapshot()).data).toBeNull();
    await expect(s.saveItem(sample())).rejects.toThrow("locked");
    await expect(s.unlock(id, "wrong")).rejects.toThrow();
    await expect(s.unlock(id, password)).rejects.toThrow("Wait");
    now += 2000;
    await s.unlock(id, password);
    expect((await new VaultService(db).snapshot()).data).toBeNull();
    db.close();
  });
  it("verifies backups before restore and failed restore preserves destination", async () => {
    const db = database(),
      s = new VaultService(db);
    await s.create("Personal", password);
    const item = sample();
    await s.saveItem(item);
    const raw = await s.backup(password);
    expect(await s.previewBackup(raw, password)).toEqual({
      name: "Personal",
      count: 1,
    });
    await expect(
      s.restore(raw, "wrong", "replace", password),
    ).rejects.toThrow();
    expect((await s.snapshot()).data?.items[0]?.id).toBe(item.id);
    const other = new VaultService(database());
    await other.restore(raw, password, "new");
    expect((await other.snapshot()).data?.items[0]?.title).toBe(item.title);
    other.db.close();
    db.close();
  });
  it("detects concurrent stale writes without overwriting", async () => {
    const db = database(),
      a = new VaultService(db),
      b = new VaultService(db);
    await a.create("Personal", password);
    const id = (await a.snapshot()).activeId!;
    await b.unlock(id, password);
    await a.saveItem(sample());
    await expect(b.saveItem(sample())).rejects.toThrow("changed");
    expect((await db.list())[0]?.revision).toBe(2);
    db.close();
  });
  it("deduplicates imports transactionally and moves between independent vaults", async () => {
    const db = database(),
      s = new VaultService(db);
    await s.create("Target", password);
    const target = (await s.snapshot()).activeId!;
    await s.create("Source", password);
    const item = sample();
    await s.importItems([item, item], "skip");
    expect((await s.snapshot()).data?.items).toHaveLength(1);
    const sourceItem = (await s.snapshot()).data!.items[0]!;
    await s.move([sourceItem.id], target, password);
    expect((await s.snapshot()).data?.items).toHaveLength(0);
    await s.unlock(target, password);
    expect((await s.snapshot()).data?.items).toHaveLength(1);
    db.close();
  });
});
describe("origin and message validation", () => {
  it.each([
    "https://evil-example.com",
    "https://example.com.evil.test",
    "http://example.com",
    "https://sub.example.com",
    "https://example.com:8443",
    "https://user@example.com",
  ])("rejects %s", (target) =>
    expect(matchesOrigin("https://example.com", target)).toBe(false),
  );
  it("canonicalizes origin, IDN and default port without broadening domain policy", () => {
    expect(
      matchesOrigin(
        "https://EXAMPLE.com:443/login",
        "https://example.com/signin",
      ),
    ).toBe(true);
    expect(matchesOrigin("https://bücher.de", "https://xn--bcher-kva.de")).toBe(
      true,
    );
  });
  it("blocks privileged content-script, foreign extension and unknown view senders", () => {
    const root = "chrome-extension://abcdef/";
    expect(
      isTrustedView({ id: "abcdef", url: root + "popup.html" }, "abcdef", root),
    ).toBe(true);
    expect(
      isTrustedView(
        { id: "abcdef", url: "https://example.com", frameId: 0 },
        "abcdef",
        root,
      ),
    ).toBe(false);
    expect(
      isTrustedView(
        { id: "abcdef", url: "chrome-extension://another/popup.html" },
        "abcdef",
        root,
      ),
    ).toBe(false);
    expect(
      isTrustedView(
        { id: "foreign", url: root + "popup.html" },
        "abcdef",
        root,
      ),
    ).toBe(false);
    expect(
      isTrustedView(
        { id: "abcdef", url: root + "vault.html", frameId: 1 },
        "abcdef",
        root,
      ),
    ).toBe(false);
    expect(
      requestSchema.safeParse({ action: "lock", extra: "untrusted" }).success,
    ).toBe(false);
  });
});
describe("random generator", () => {
  it("generates passwords satisfying selected sets and excludes ambiguous characters", () => {
    for (let n = 0; n < 30; n++) {
      const { value } = generate(defaultGenerator);
      expect(value).toHaveLength(24);
      expect(value).toMatch(/[A-Z]/);
      expect(value).toMatch(/[a-z]/);
      expect(value).toMatch(/[2-9]/);
      expect(value).toMatch(/[!@#$%^&*()\-_=+[\]{}:,.?]/);
      expect(value).not.toMatch(/[Il1O0o]/);
    }
  });
  it("generates PINs and local passphrases and rejects invalid options", () => {
    expect(
      generate({ ...defaultGenerator, mode: "pin", length: 8 }).value,
    ).toMatch(/^\d{8}$/);
    expect(
      generate({ ...defaultGenerator, mode: "passphrase" }).value.split("-"),
    ).toHaveLength(8);
    expect(() => secureIndex(0)).toThrow();
    expect(() =>
      generate({
        ...defaultGenerator,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
      }),
    ).toThrow();
  });
});
describe("RFC 6238", () => {
  it.each([
    [59000, "94287082"],
    [1111111109000, "07081804"],
    [1111111111000, "14050471"],
    [1234567890000, "89005924"],
    [2000000000000, "69279037"],
    [20000000000000, "65353130"],
  ])("matches SHA1 vector at %s", async (time, code) =>
    expect(
      (
        await totp(
          "otpauth://totp/Test?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&digits=8",
          Number(time),
        )
      ).code,
    ).toBe(code),
  );
  it("rejects HOTP and invalid secrets", () => {
    expect(() => parseTotp("otpauth://hotp/Test?secret=AAAA")).toThrow();
    expect(() => parseTotp("invalid")).toThrow();
  });
});
describe("data portability and audit", () => {
  it("parses quoted multiline CSV and prevents spreadsheet formulas on export", () => {
    expect(parseCsv('name,notes\r\n"one","line\n""two"""')).toEqual([
      ["name", "notes"],
      ["one", 'line\n"two"'],
    ]);
    const item = { ...sample(), title: '=HYPERLINK("evil")' };
    expect(exportCsv([item])).toContain("'=HYPERLINK");
  });
  it("imports Chrome CSV and Bitwarden JSON; rejects malformed data", () => {
    expect(
      parseImport(
        "name,url,username,password\nExample,https://example.invalid,user,secret",
      ).items[0]?.title,
    ).toBe("Example");
    expect(
      parseImport(
        JSON.stringify({
          items: [
            {
              type: 1,
              name: "Example",
              login: { username: "user", password: "secret" },
            },
            { type: 5, name: "Unsupported item" },
          ],
        }),
      ).skipped,
    ).toBe(1);
    expect(() => parseImport('name,password\n"unclosed')).toThrow();
    expect(() => parseImport('[{"__proto__":{"polluted":true}}]')).toThrow();
  });
  it("uses actual secrets to identify reuse, weak passwords and insecure websites", () => {
    const a = {
        ...sample(),
        password: "short",
        urls: ["http://example.invalid"],
      },
      b = { ...sample(), password: "short" };
    expect(
      auditItems([a, b]).filter((i) => i.title === "Reused password"),
    ).toHaveLength(2);
    expect(auditItems([a]).some((i) => i.title === "Unencrypted website")).toBe(
      true,
    );
  });
});

describe("additional RFC 6238 algorithm vectors", () => {
  function base32(input: string) {
    let bits = 0,
      value = 0,
      output = "";
    for (const byte of new TextEncoder().encode(input)) {
      value = (value << 8) | byte;
      bits += 8;
      while (bits >= 5) {
        bits -= 5;
        output += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(value >>> bits) & 31];
      }
    }
    if (bits)
      output += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(value << (5 - bits)) & 31];
    return output;
  }
  const times = [
    59, 1111111109, 1111111111, 1234567890, 2000000000, 20000000000,
  ];
  for (const [algorithm, secret, expected] of [
    [
      "SHA256",
      "12345678901234567890123456789012",
      ["46119246", "68084774", "67062674", "91819424", "90698825", "77737706"],
    ],
    [
      "SHA512",
      "1234567890123456789012345678901234567890123456789012345678901234",
      ["90693936", "25091201", "99943326", "93441116", "38618901", "47863826"],
    ],
  ] as const)
    it.each(times.map((time, index) => ({ time, code: expected[index] })))(
      `${algorithm} at $time`,
      async ({ time, code }) =>
        expect(
          (
            await totp(
              `otpauth://totp/Fixture?secret=${base32(secret)}&algorithm=${algorithm}&digits=8`,
              time * 1000,
            )
          ).code,
        ).toBe(code),
    );
});

describe("session invalidation races", () => {
  it("rechecks expiry after waiting for IndexedDB", async () => {
    let now = 1000;
    const db = database(),
      s = new VaultService(db, () => now);
    await s.create("Expiry fixture", password);
    const list = db.listIds.bind(db);
    db.listIds = async () => {
      const ids = await list();
      now += 600001;
      return ids;
    };
    expect((await s.snapshot()).data).toBeNull();
    db.close();
  });
  it("issues a fresh token on each unlock", async () => {
    const db = database(),
      s = new VaultService(db);
    await s.create("Token fixture", password);
    const before = await s.snapshot();
    s.lock();
    await s.unlock(before.activeId!, password);
    expect((await s.snapshot()).sessionToken).not.toBe(before.sessionToken);
    db.close();
  });
});
