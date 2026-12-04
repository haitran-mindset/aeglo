import { describe, it, expect, vi } from "vitest";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
import {
  itemSchema,
  itemTemplateSchema,
  preferencesSchema,
  vaultDataSchema,
} from "../core/schema";
import { createEnvelope } from "../core/crypto";
import { DAY } from "../core/item-lifecycle";
const master = "synthetic-history-master-42!";
const fixture = () =>
  itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title: "Synthetic history",
    username: "user",
    password: "old-private-secret",
    urls: ["https://example.invalid"],
    createdAt: 1,
    updatedAt: 1,
  });
async function setup() {
  let now = Date.parse("2026-12-04T00:00:00Z");
  const db = new VaultDatabase("lifecycle-" + crypto.randomUUID()),
    service = new VaultService(db, () => now);
  await service.create("Synthetic", master);
  return {
    db,
    service,
    advance(ms: number) {
      now += ms;
    },
    now: () => now,
  };
}
const current = (service: VaultService) => service.getSession().data.items[0]!;
describe("encrypted item lifecycle", () => {
  it("captures prior content without nested history and ignores last-used-only updates", async () => {
    const f = await setup();
    try {
      await f.service.saveItem(fixture());
      f.advance(1);
      await f.service.saveItem({
        ...current(f.service),
        password: "new-private-secret",
      });
      let item = current(f.service);
      expect(item.history).toHaveLength(1);
      expect(item.history![0]!.snapshot.password).toBe("old-private-secret");
      expect(item.history![0]!.changes).toEqual(["password"]);
      expect(item.history![0]!.snapshot).not.toHaveProperty("history");
      await f.service.saveItem(
        { ...item, lastUsedAt: f.now(), history: [] },
        "autofill-completed",
      );
      item = current(f.service);
      expect(item.history).toHaveLength(1);
      expect(JSON.stringify(await f.db.list())).not.toMatch(
        /old-private-secret|new-private-secret/,
      );
      expect(
        itemSchema.safeParse({
          ...item,
          history: [
            {
              ...item.history![0],
              snapshot: { ...item.history![0]!.snapshot, history: [] },
            },
          ],
        }).success,
      ).toBe(false);
    } finally {
      f.db.close();
    }
  });
  it("enforces count and age limits and prunes on the next unlock", async () => {
    const f = await setup();
    try {
      await f.service.saveItem(fixture());
      await f.service.preferences({
        ...f.service.getSession().data.preferences,
        historyLimit: 5,
        historyRetentionDays: 30,
      });
      for (let i = 0; i < 9; i++) {
        f.advance(1);
        await f.service.saveItem({
          ...current(f.service),
          password: "version-" + i,
        });
      }
      expect(current(f.service).history).toHaveLength(5);
      const id = f.service.getSession().envelope.id;
      f.service.lock();
      f.advance(31 * DAY);
      await f.service.unlock(id, master);
      expect(current(f.service).history).toHaveLength(0);
      expect(current(f.service).password).toBe("version-8");
    } finally {
      f.db.close();
    }
  });
  it("requires verification to restore and preserves identity, archive state and current content as a new version", async () => {
    const f = await setup();
    try {
      await f.service.saveItem(fixture());
      const created = current(f.service).createdAt;
      f.advance(2);
      await f.service.saveItem({
        ...current(f.service),
        password: "latest-private-secret",
      });
      const version = current(f.service).history![0]!;
      await f.service.bulk([current(f.service).id], "archive");
      const id = current(f.service).id;
      await expect(
        f.service.restoreVersion(id, version.id, "wrong"),
      ).rejects.toThrow();
      expect(current(f.service).password).toBe("latest-private-secret");
      f.advance(1001);
      await f.service.restoreVersion(id, version.id, master);
      expect(current(f.service)).toMatchObject({
        id,
        createdAt: created,
        status: "archived",
        password: "old-private-secret",
      });
      expect(current(f.service).history!.at(-1)!.snapshot.password).toBe(
        "latest-private-secret",
      );
      await f.service.bulk([id], "trash");
      await expect(
        f.service.restoreVersion(id, version.id, master),
      ).rejects.toThrow("Restore the item from Trash");
    } finally {
      f.db.close();
    }
  });
  it("keeps the original trash deadline across repeat trash/favorite updates and restores before expiration", async () => {
    const f = await setup();
    try {
      await f.service.saveItem(fixture());
      const id = current(f.service).id;
      await f.service.bulk([id], "trash");
      const at = current(f.service).trashedAt;
      const vaultId = f.service.getSession().envelope.id;
      f.advance(29 * DAY);
      await f.service.unlock(vaultId, master);
      await f.service.bulk([id], "favorite");
      await f.service.bulk([id], "trash");
      expect(current(f.service).trashedAt).toBe(at);
      await f.service.bulk([id], "restore");
      expect(current(f.service).trashedAt).toBeUndefined();
      await f.service.bulk([id], "trash");
      const second = current(f.service).trashedAt!;
      expect(second).toBeGreaterThan(at!);
      f.advance(30 * DAY);
      await f.service.unlock(
        f.service.status().activeId ?? (await f.db.listIds())[0]!,
        master,
      );
      expect(f.service.getSession().data.items).toHaveLength(0);
    } finally {
      f.db.close();
    }
  });
  it("migrates legacy trash timestamps and cleans it at the deadline without deleting active items", async () => {
    const db = new VaultDatabase("legacy-" + crypto.randomUUID());
    let now = Date.parse("2026-12-04T00:00:00Z");
    try {
      const active = fixture(),
        trash = {
          ...fixture(),
          id: crypto.randomUUID(),
          status: "trash" as const,
          updatedAt: now - 29 * DAY,
        };
      const created = await createEnvelope(
        master,
        vaultDataSchema.parse({
          version: 1,
          name: "Legacy",
          items: [active, trash],
          preferences: preferencesSchema.parse({}),
        }),
      );
      await db.save(created.envelope);
      const service = new VaultService(db, () => now);
      await service.unlock(created.envelope.id, master);
      expect(
        service.getSession().data.items.find((item) => item.id === trash.id)
          ?.trashedAt,
      ).toBe(trash.updatedAt);
      service.lock();
      now += DAY;
      await service.unlock(created.envelope.id, master);
      expect(service.getSession().data.items.map((item) => item.id)).toEqual([
        active.id,
      ]);
    } finally {
      db.close();
    }
  });
  it("saves strict templates, rejects duplicate names/fields and leaves instances intact after deletion", async () => {
    const f = await setup();
    try {
      const template = itemTemplateSchema.parse({
        id: crypto.randomUUID(),
        name: "Custom access",
        fields: [{ name: "Access key", kind: "secret" }],
      });
      await f.service.saveTemplate(template);
      expect(
        itemTemplateSchema.safeParse({
          ...template,
          fields: [...template.fields, { name: " access KEY ", kind: "text" }],
        }).success,
      ).toBe(false);
      await expect(
        f.service.saveTemplate({ ...template, id: crypto.randomUUID() }),
      ).rejects.toThrow("name already exists");
      await f.service.saveItem({
        ...fixture(),
        type: "custom",
        templateId: template.id,
        templateName: template.name,
        fields: [
          { name: "Access key", kind: "secret", value: "retained-secret" },
        ],
      });
      await f.service.deleteTemplate(template.id);
      expect(f.service.getSession().data.templates).toHaveLength(0);
      expect(current(f.service).fields[0]?.value).toBe("retained-secret");
      expect(JSON.stringify(await f.db.list())).not.toContain("Custom access");
    } finally {
      f.db.close();
    }
  });
  it("preserves histories and templates through encrypted backup and collision-safe merge", async () => {
    const f = await setup();
    try {
      const template = itemTemplateSchema.parse({
        id: crypto.randomUUID(),
        name: "Template",
        fields: [{ name: "Secret", kind: "secret" }],
      });
      await f.service.saveTemplate(template);
      await f.service.saveItem({
        ...fixture(),
        type: "custom",
        templateId: template.id,
        templateName: template.name,
      });
      await f.service.saveItem({ ...current(f.service), password: "changed" });
      const backup = await f.service.backup(master);
      await f.service.saveTemplate({
        ...template,
        fields: [{ name: "Other", kind: "text" }],
      });
      await f.service.restore(backup, master, "merge", master);
      const data = f.service.getSession().data;
      expect(data.templates).toHaveLength(2);
      expect(data.items).toHaveLength(2);
      const imported = data.items[1]!;
      expect(imported.templateId).not.toBe(template.id);
      expect(imported.history).toHaveLength(1);
      await f.service.restoreVersion(
        imported.id,
        imported.history![0]!.id,
        master,
      );
      expect(f.service.getSession().data.items[1]?.password).toBe(
        "old-private-secret",
      );
      await f.service.restore(backup, master, "new");
      expect(f.service.getSession().data.templates?.[0]?.name).toBe("Template");
      expect(current(f.service).history).toHaveLength(1);
    } finally {
      f.db.close();
    }
  });
  it("does not discard in-memory versions or trash when an encrypted maintenance write fails", async () => {
    const f = await setup();
    try {
      await f.service.saveItem(fixture());
      await f.service.bulk([current(f.service).id], "trash");
      const state = structuredClone(f.service.getSession().data);
      const failure = vi
        .spyOn(f.db, "save")
        .mockRejectedValueOnce(new Error("Quota exceeded"));
      // Keep a live session for this artificial clock jump, as the alarm checks expiry first.
      f.service.getSession().expiresAt = f.now() + 40 * DAY;
      f.advance(30 * DAY);
      await expect(f.service.maintenance()).rejects.toThrow("Quota exceeded");
      expect(f.service.getSession().data).toEqual(state);
      failure.mockRestore();
    } finally {
      f.db.close();
    }
  });
});
