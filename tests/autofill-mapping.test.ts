import { describe, it, expect } from "vitest";
import { autofillMappingSchema, itemSchema } from "../core/schema";
import { requestSchema } from "../core/messages";
import { parseImport } from "../core/portability";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
const origin = "https://example.invalid";
const mapping = {
  origin,
  username: { by: "id" as const, value: "identity" },
  password: { by: "name" as const, value: "Secret" },
};
const item = () =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title: "Mapping fixture",
    username: "synthetic-user",
    password: "synthetic-mapping-password-42!",
    urls: [origin + "/login"],
    autofillMappings: [mapping],
    createdAt: 1,
    updatedAt: 1,
  });
describe("manual autofill mapping contracts", () => {
  it("keeps existing records valid and accepts exact literal id/name rules", () => {
    expect(item().autofillMappings).toEqual([mapping]);
    const old = { ...item() };
    delete old.autofillMappings;
    expect(itemSchema.parse(old).autofillMappings).toBeUndefined();
    expect(
      autofillMappingSchema.parse({
        ...mapping,
        username: { by: "name", value: 'identity"],input' },
      }).username?.value,
    ).toBe('identity"],input');
  });
  it("preserves omitted login fields in encrypted item snapshots and rejects unknown roles", () => {
    const saved = itemSchema.parse({
      ...item(),
      disabledLoginFields: ["username"],
    });
    expect(saved.disabledLoginFields).toEqual(["username"]);
    expect(
      itemSchema.safeParse({ ...item(), disabledLoginFields: ["email"] })
        .success,
    ).toBe(false);
    expect(
      itemSchema.safeParse({
        ...item(),
        disabledLoginFields: ["username", "password", "username"],
      }).success,
    ).toBe(false);
  });
  it("rejects non-HTTPS, non-origin and credential-bearing targets", () => {
    for (const target of [
      "http://example.invalid",
      origin + "/login",
      origin + "/",
      "https://user:secret@example.invalid",
      "https://EXAMPLE.invalid",
    ])
      expect(
        autofillMappingSchema.safeParse({ ...mapping, origin: target }).success,
      ).toBe(false);
  });
  it("rejects empty, arbitrary-selector, excessive and unknown rules", () => {
    for (const username of [
      { by: "id", value: "" },
      { by: "css", value: "input" },
      { by: "id", value: "x".repeat(201) },
      { by: "id", value: "identity", script: "alert(1)" },
    ])
      expect(
        autofillMappingSchema.safeParse({ ...mapping, username }).success,
      ).toBe(false);
    expect(autofillMappingSchema.safeParse({ origin }).success).toBe(false);
  });
  it("binds each mapping to a unique saved origin and to login records", () => {
    expect(
      itemSchema.safeParse({ ...item(), urls: ["https://other.invalid"] })
        .success,
    ).toBe(false);
    expect(itemSchema.safeParse({ ...item(), type: "note" }).success).toBe(
      false,
    );
    expect(
      itemSchema.safeParse({ ...item(), autofillMappings: [mapping, mapping] })
        .success,
    ).toBe(false);
  });
  it("accepts a metadata-only authenticated preview shape and rejects credential fields", () => {
    expect(
      requestSchema.safeParse({ action: "preview-mapping", tabId: 4, mapping })
        .success,
    ).toBe(true);
    expect(
      requestSchema.safeParse({
        action: "preview-mapping",
        tabId: 4,
        mapping,
        password: "synthetic-only",
      }).success,
    ).toBe(false);
  });
  it("preserves mappings in Aeglo JSON imports", () => {
    expect(
      parseImport(JSON.stringify([item()])).items[0]?.autofillMappings,
    ).toEqual([mapping]);
  });
  it("preserves mappings through encrypted persistence, backup and restore", async () => {
    const database = new VaultDatabase("mapping-" + crypto.randomUUID()),
      service = new VaultService(database),
      master = "synthetic-mapping-master-42!";
    try {
      await service.create("Mapping", master);
      await service.saveItem(item());
      const raw = await service.backup(master);
      expect(raw).not.toContain("identity");
      service.lock();
      const vault = (await database.list())[0]!;
      await service.unlock(vault.id, master);
      expect(
        (await service.snapshot()).data?.items[0]?.autofillMappings,
      ).toEqual([mapping]);
      await service.restore(raw, master, "new");
      expect(
        (await service.snapshot()).data?.items[0]?.autofillMappings,
      ).toEqual([mapping]);
    } finally {
      service.lock();
      await database.delete();
    }
  });
});
