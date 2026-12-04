import { describe, it, expect } from "vitest";
import { performance } from "node:perf_hooks";
import { createEnvelope, unlockEnvelope, updateEnvelope } from "../core/crypto";
import { itemSchema, preferencesSchema, type VaultData } from "../core/schema";
import { auditItems } from "../core/security";
describe("bounded synthetic large-vault workload", () => {
  it("round-trips 10000 records and audits them without dropping data", async () => {
    const items = Array.from({ length: 10000 }, (_, index) =>
      itemSchema.parse({
        id: crypto.randomUUID(),
        type: "login",
        title: `Synthetic benchmark ${index}`,
        username: `synthetic-${index}@example.invalid`,
        password: `synthetic-password-${index}-42!`,
        urls: ["https://example.invalid"],
        createdAt: 1,
        updatedAt: 1,
      }),
    );
    const data: VaultData = {
      version: 1,
      name: "Synthetic benchmark",
      items,
      preferences: preferencesSchema.parse({}),
    };
    const start = performance.now(),
      created = await createEnvelope("synthetic-benchmark-master-42!", data),
      createdMs = performance.now() - start;
    const unlockStart = performance.now(),
      opened = await unlockEnvelope(
        created.envelope,
        "synthetic-benchmark-master-42!",
      ),
      unlockMs = performance.now() - unlockStart;
    const mutationStart = performance.now(),
      updated = await updateEnvelope(created.envelope, opened.key, {
        ...opened.data,
        items: opened.data.items.map((item, index) =>
          index === 9999 ? { ...item, favorite: true } : item,
        ),
      }),
      mutationMs = performance.now() - mutationStart;
    const auditStart = performance.now(),
      issues = auditItems(opened.data.items),
      auditMs = performance.now() - auditStart;
    expect(opened.data.items).toHaveLength(10000);
    expect(opened.data.items[9999]?.id).toBe(items[9999]?.id);
    expect(updated.revision).toBe(2);
    expect(issues.filter((i) => i.title === "Reused password")).toHaveLength(0);
    // Performance evidence only; avoid hardware-specific timing assertions.
    console.info(
      JSON.stringify({
        benchmark: "10000 synthetic records",
        argon2MemoryKiB: created.envelope.kdf.memory,
        createMs: Math.round(createdMs),
        unlockMs: Math.round(unlockMs),
        mutationMs: Math.round(mutationMs),
        auditMs: Math.round(auditMs),
        encryptedBytes: JSON.stringify(updated).length,
      }),
    );
  });
});
