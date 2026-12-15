import { describe, expect, it } from "vitest";
import { buildOtpAuthUri, decodeBase32, parseTotp, totp } from "../core/totp";
import {
  buildOtpAuthMigrationBatches,
  encodeBase32,
  parseOtpAuthMigration,
} from "../core/totp-migration";
import { requestSchema } from "../core/messages";

describe("TOTP URI and Google Authenticator migration", () => {
  const secret = "JBSWY3DPEHPK3PXP";

  it("extracts issuer and label and round-trips buildOtpAuthUri", () => {
    const uri = `otpauth://totp/GitHub:alice%40example.com?secret=${secret}&issuer=GitHub&algorithm=SHA256&digits=8&period=30`;
    const parsed = parseTotp(uri);
    expect(parsed.issuer).toBe("GitHub");
    expect(parsed.label).toBe("alice@example.com");
    expect(parsed.algorithm).toBe("SHA-256");
    expect(parsed.digits).toBe(8);

    const rebuilt = buildOtpAuthUri(uri);
    const reparsed = parseTotp(rebuilt);
    expect(reparsed).toEqual(parsed);
  });

  it("round-trips Base32 encoding and decoding", () => {
    const raw = decodeBase32(secret);
    expect(encodeBase32(raw)).toBe(secret);
  });

  it("encodes and decodes Google Authenticator migration batches", async () => {
    const accounts = Array.from({ length: 10 }, (_, idx) => ({
      input: secret,
      issuer: `Service${idx + 1}`,
      label: `user${idx + 1}@example.com`,
    }));
    const batches = buildOtpAuthMigrationBatches(accounts, 8);
    expect(batches).toHaveLength(2);

    const decodedAll = batches.flatMap((batch) => {
      const res = parseOtpAuthMigration(batch);
      expect(res.skipped).toBe(0);
      return res.accounts;
    });

    expect(decodedAll).toHaveLength(10);
    expect(decodedAll[0]?.title).toBe("Service1");
    expect(decodedAll[0]?.username).toBe("user1@example.com");
    expect(decodedAll[9]?.title).toBe("Service10");

    const codeOriginal = await totp(secret, 59_000);
    const codeMigrated = await totp(decodedAll[0]!.uri, 59_000);
    expect(codeMigrated.code).toBe(codeOriginal.code);
  });

  it("accepts capture-tab-qr and verify-totp-export messages", () => {
    expect(requestSchema.parse({ action: "capture-tab-qr" })).toEqual({
      action: "capture-tab-qr",
    });
    expect(
      requestSchema.parse({
        action: "verify-totp-export",
        password: "correct-horse-battery-staple",
      }),
    ).toEqual({
      action: "verify-totp-export",
      password: "correct-horse-battery-staple",
    });
  });
});
