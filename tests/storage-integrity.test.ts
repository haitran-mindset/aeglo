import { describe, it, expect, vi } from "vitest";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
import { itemSchema } from "../core/schema";
const master = "synthetic-storage-master-42!",
  replacement = "synthetic-replacement-master-42!";
const item = (title = "Synthetic item") =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title,
    password: "synthetic-only",
    createdAt: 1234,
    updatedAt: 5678,
  });
const db = () => new VaultDatabase("integrity-" + crypto.randomUUID());
describe("storage failure recovery", () => {
  it("preserves persisted and in-memory data when a quota write fails", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Quota", master);
    await service.saveItem(item());
    const before = await database.list(),
      state = await service.snapshot();
    const write = vi
      .spyOn(database.vaults, "put")
      .mockRejectedValueOnce(
        new DOMException("Synthetic storage full", "QuotaExceededError"),
      );
    await expect(service.saveItem(item("Must not be saved"))).rejects.toThrow();
    write.mockRestore();
    expect(await database.list()).toEqual(before);
    expect((await service.snapshot()).data).toEqual(state.data);
    database.close();
  });
  it("rolls back both vaults when a cross-vault transaction aborts after the first write", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Destination", master);
    const target = (await service.snapshot()).activeId!;
    await service.create("Source", master);
    const source = item();
    await service.saveItem(source);
    const before = await database.list();
    const write = vi
      .spyOn(database.vaults, "bulkPut")
      .mockImplementationOnce((values) =>
        database.vaults.put(values[0]!).then(() => {
          throw new DOMException("Synthetic write abort", "QuotaExceededError");
        }),
      );
    await expect(service.move([source.id], target, master)).rejects.toThrow();
    write.mockRestore();
    expect(await database.list()).toEqual(before);
    expect((await service.snapshot()).data?.items.map((i) => i.id)).toEqual([
      source.id,
    ]);
    database.close();
  });
  it("keeps the original password and key wrapper after a failed password change", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Rewrap", master);
    const id = (await service.snapshot()).activeId!;
    const before = await database.list();
    const write = vi
      .spyOn(database, "save")
      .mockRejectedValueOnce(new Error("Synthetic write failure"));
    await expect(service.changePassword(master, replacement)).rejects.toThrow();
    write.mockRestore();
    expect(await database.list()).toEqual(before);
    await service.unlock(id, master);
    expect((await service.snapshot()).data?.name).toBe("Rewrap");
    database.close();
  });
  it("rejects stale writers after another session rewraps the key without advancing data revision", async () => {
    const database = db(),
      first = new VaultService(database),
      stale = new VaultService(database);
    await first.create("Concurrent rewrap", master);
    const id = (await first.snapshot()).activeId!;
    await stale.unlock(id, master);
    await first.changePassword(master, replacement);
    const wrapped = await database.list();
    await expect(stale.saveItem(item())).rejects.toThrow(/changed/i);
    expect(await database.list()).toEqual(wrapped);
    await first.unlock(id, replacement);
    expect((await first.snapshot()).data?.name).toBe("Concurrent rewrap");
    database.close();
  });
  it("never overwrites or deletes a corrupt stored envelope while unlocking", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Corrupt", master);
    const id = (await service.snapshot()).activeId!;
    const envelope = (await database.vaults.get(id))!;
    const corrupt = {
      ...envelope,
      data: {
        ...envelope.data,
        ciphertext: "AAAA" + envelope.data.ciphertext.slice(4),
      },
    };
    await database.vaults.put(corrupt);
    await expect(service.unlock(id, master)).rejects.toThrow();
    expect(await database.vaults.get(id)).toEqual(corrupt);
    expect((await service.snapshot()).data).toBeNull();
    database.close();
  });
  it("preserves imported timestamps and treats different card numbers as different records", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Import", master);
    const a = itemSchema.parse({
        ...item("Same title"),
        type: "card",
        fields: [
          { name: "Card number", kind: "secret", value: "4111111111111111" },
        ],
      }),
      b = {
        ...a,
        id: crypto.randomUUID(),
        fields: [
          {
            name: "Card number",
            kind: "secret" as const,
            value: "5555555555554444",
          },
        ],
      };
    expect(await service.importItems([a, b], "skip")).toBe(2);
    expect((await service.snapshot()).data?.items[0]?.createdAt).toBe(1234);
    database.close();
  });
  it("keeps the destination on replace failure and merges with distinct IDs on success", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Source", master);
    await service.saveItem(item("Source item"));
    const backup = await service.backup(master);
    await service.create("Destination", replacement);
    const original = item("Destination item");
    await service.saveItem(original);
    const before = await database.list();
    const write = vi
      .spyOn(database, "save")
      .mockRejectedValueOnce(new Error("Synthetic restore failure"));
    await expect(
      service.restore(backup, master, "replace", replacement),
    ).rejects.toThrow();
    write.mockRestore();
    expect(await database.list()).toEqual(before);
    await service.restore(backup, master, "merge", replacement);
    const snapshot = await service.snapshot();
    expect(snapshot.data?.name).toBe("Destination");
    expect(snapshot.data?.items).toHaveLength(2);
    expect(new Set(snapshot.data?.items.map((i) => i.id)).size).toBe(2);
    database.close();
  });
  it("rejects an invalid late import record without partially writing preceding records", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Atomic import", master);
    const before = await database.list();
    await expect(
      service.importItems([item(), { ...item(), totp: "invalid" }], "keep"),
    ).rejects.toThrow();
    expect(await database.list()).toEqual(before);
    database.close();
  });
});

describe("backup bounds and reopen", () => {
  it("restores a near-limit authenticated snapshot that Aeglo itself can export", async () => {
    const database = db(),
      service = new VaultService(database);
    await service.create("Near limit", master);
    const items = Array.from({ length: 125 }, (_, index) =>
      itemSchema.parse({
        ...item(`Near-limit ${index}`),
        type: "note",
        notes: "x".repeat(100000),
      }),
    );
    await service.importItems(items, "keep");
    const raw = await service.backup(master);
    expect(Buffer.byteLength(raw)).toBeLessThan(20 * 1024 * 1024);
    const restored = new VaultService(db());
    await restored.restore(raw, master, "new");
    expect((await restored.snapshot()).data?.items).toHaveLength(125);
    expect((await restored.snapshot()).data?.items[124]?.notes).toHaveLength(
      100000,
    );
    restored.db.close();
    database.close();
  });
  it("reopens schema-v1 storage without rewriting encrypted records", async () => {
    const name = "reopen-" + crypto.randomUUID(),
      database = new VaultDatabase(name),
      service = new VaultService(database);
    await service.create("Persisted", master);
    await service.saveItem(item());
    const id = (await service.snapshot()).activeId!,
      before = await database.list();
    database.close();
    const reopened = new VaultDatabase(name),
      next = new VaultService(reopened);
    expect((await next.snapshot()).data).toBeNull();
    expect(await reopened.list()).toEqual(before);
    await next.unlock(id, master);
    expect((await next.snapshot()).data?.items).toHaveLength(1);
    reopened.close();
  });
});

describe("authenticated deletion consistency", () => {
  it("does not allow an outdated cached password wrapper to delete a changed vault", async () => {
    const database = db(),
      owner = new VaultService(database),
      stale = new VaultService(database);
    await owner.create("Deletion guard", master);
    const id = (await owner.snapshot()).activeId!;
    await stale.unlock(id, master);
    await owner.changePassword(master, replacement);
    await expect(stale.deleteVault(master)).rejects.toThrow(/changed/i);
    expect(await database.vaults.get(id)).toBeDefined();
    database.close();
  });
});
