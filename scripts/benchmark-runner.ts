import { writeFile } from "node:fs/promises";
import { createEnvelope, unlockEnvelope, updateEnvelope } from "../core/crypto";
import { itemSchema, preferencesSchema, type VaultData } from "../core/schema";
import { auditItems } from "../core/security";
async function main() {
  const data: VaultData = {
    version: 1,
    name: "Synthetic benchmark",
    items: Array.from({ length: 10000 }, (_, i) =>
      itemSchema.parse({
        id: crypto.randomUUID(),
        type: "login",
        title: `Synthetic record ${i}`,
        username: `synthetic-${i}@example.invalid`,
        password: `synthetic-benchmark-password-${i}-42!`,
        urls: ["https://example.invalid"],
        createdAt: 1,
        updatedAt: 1,
      }),
    ),
    preferences: preferencesSchema.parse({}),
  };
  const timings: Record<string, number> = {};
  let start = performance.now();
  const created = await createEnvelope("synthetic-benchmark-master-42!", data);
  timings.createMs = performance.now() - start;
  start = performance.now();
  const opened = await unlockEnvelope(
    created.envelope,
    "synthetic-benchmark-master-42!",
  );
  timings.unlockMs = performance.now() - start;
  start = performance.now();
  const updated = await updateEnvelope(created.envelope, opened.key, {
    ...opened.data,
    items: opened.data.items.map((item, i) =>
      i === 9999 ? { ...item, favorite: true } : item,
    ),
  });
  timings.mutationMs = performance.now() - start;
  start = performance.now();
  const issues = auditItems(opened.data.items);
  timings.auditMs = performance.now() - start;
  const result = {
    measuredAt: new Date().toISOString(),
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    records: opened.data.items.length,
    encryptedBytes: Buffer.byteLength(JSON.stringify(updated)),
    argon2: {
      memoryKiB: created.envelope.kdf.memory,
      iterations: created.envelope.kdf.iterations,
      parallelism: created.envelope.kdf.parallelism,
    },
    timingsMs: Object.fromEntries(
      Object.entries(timings).map(([key, value]) => [key, Math.round(value)]),
    ),
    issues: issues.length,
    limitation:
      "Single synthetic Node run, not a low-end or browser performance certification.",
  };
  await writeFile(
    "docs/PERFORMANCE_RESULTS.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result, null, 2));
}
void main().catch(() => {
  console.error("Synthetic benchmark failed.");
  process.exitCode = 1;
});
