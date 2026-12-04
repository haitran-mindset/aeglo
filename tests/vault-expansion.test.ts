import { describe, it, expect } from "vitest";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
import { authenticateVaultData } from "../core/crypto";
import { activitySchema, itemSchema } from "../core/schema";
import { developerKind, expiryStatus } from "../core/developer";
import { isTrustedView, requestSchema } from "../core/messages";
const master = "synthetic-expansion-master-42!";
const sample = () =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "developer",
    title: "Synthetic API",
    fields: [
      { name: "API key", kind: "secret", value: "private-synthetic-value" },
    ],
    createdAt: 1,
    updatedAt: 1,
  });
const database = () => new VaultDatabase("expansion-" + crypto.randomUUID());
describe("vault security expansion", () => {
  it("authenticates persisted ciphertext and detects tampering without overwriting it", async () => {
    const db = database(),
      service = new VaultService(db);
    try {
      await service.create("Synthetic", master);
      await service.saveItem(sample());
      const result = await service.integrityCheck();
      expect(result.items).toBe(1);
      expect(result.bytes).toBeGreaterThan(100);
      const session = service.getSession(),
        valid = session.envelope;
      const tampered = {
        ...valid,
        data: {
          ...valid.data,
          ciphertext:
            (valid.data.ciphertext[0] === "A" ? "B" : "A") +
            valid.data.ciphertext.slice(1),
        },
      };
      await expect(
        authenticateVaultData(tampered, session.key),
      ).rejects.toThrow();
      await db.vaults.put(tampered);
      await expect(service.integrityCheck()).rejects.toThrow(
        "Stored vault changed",
      );
      expect((await db.vaults.get(valid.id))?.data.ciphertext).toBe(
        tampered.data.ciphertext,
      );
      await expect(service.recordActivity("vault-updated")).rejects.toThrow(
        "Vault changed",
      );
    } finally {
      db.close();
    }
  });
  it("records only bounded enum/timestamp metadata inside encryption and preserves history in backup", async () => {
    const db = database(),
      service = new VaultService(db);
    try {
      await service.create("Synthetic", master);
      await service.saveItem(sample());
      for (let i = 0; i < 205; i++)
        await service.recordActivity("verification-succeeded");
      const history = (await service.snapshot()).data!.activity!;
      expect(history).toHaveLength(200);
      expect(
        history.every(
          (event) => Object.keys(event).sort().join() === "at,kind",
        ),
      ).toBe(true);
      expect(
        activitySchema.safeParse({ ...history[0], secret: "forbidden" })
          .success,
      ).toBe(false);
      expect(JSON.stringify(await db.list())).not.toContain(
        "private-synthetic-value",
      );
      const backup = await service.backup(master);
      await service.restore(backup, master, "new");
      expect((await service.snapshot()).data!.activity).toHaveLength(200);
      expect((await service.snapshot()).data!.activity!.at(-1)?.kind).toBe(
        "backup-requested",
      );
    } finally {
      db.close();
    }
  });
  it("requires a fresh password for permanent deletion and throttles invalid attempts", async () => {
    let now = 10000;
    const db = database(),
      service = new VaultService(db, () => now);
    try {
      await service.create("Synthetic", master);
      const item = sample();
      await service.saveItem(item);
      await service.bulk([item.id], "trash");
      await expect(
        service.bulk([item.id], "delete", "wrong"),
      ).rejects.toThrow();
      expect((await service.snapshot()).data!.items).toHaveLength(1);
      await expect(service.bulk([item.id], "delete", master)).rejects.toThrow(
        "Too many attempts",
      );
      now += 1001;
      await service.bulk([item.id], "delete", master);
      expect((await service.snapshot()).data!.items).toHaveLength(0);
      expect((await service.snapshot()).data!.activity!.at(-1)?.kind).toBe(
        "items-deleted",
      );
    } finally {
      db.close();
    }
  });
  it("validates developer JSON, keeps old fields and derives expiry labels", () => {
    const item = sample();
    expect(developerKind(item).value).toBe("api-key");
    expect(
      itemSchema.safeParse({
        ...item,
        fields: [{ name: "JSON secrets", kind: "secret", value: "invalid" }],
      }).success,
    ).toBe(false);
    expect(
      expiryStatus(
        {
          ...item,
          fields: [
            { name: "Expiration date", kind: "date", value: "2026-01-01" },
          ],
        },
        Date.parse("2026-02-01"),
      ),
    ).toBe("Expired");
  });
  it("allows top-level sidepanel views but never grants inline frames private transport access", () => {
    const root = "chrome-extension://aeglo/";
    expect(
      isTrustedView(
        { id: "aeglo", url: root + "sidepanel.html", frameId: 0 },
        "aeglo",
        root,
      ),
    ).toBe(true);
    expect(
      isTrustedView(
        { id: "aeglo", url: root + "inline.html", frameId: 1 },
        "aeglo",
        root,
      ),
    ).toBe(false);
    expect(
      requestSchema.safeParse({
        action: "integrity-check",
        password: "unexpected",
      }).success,
    ).toBe(false);
  });
});
