import Dexie, { type EntityTable } from "dexie";
import { envelopeSchema, type Envelope } from "./schema";
export class VaultDatabase extends Dexie {
  vaults!: EntityTable<Envelope, "id">;
  constructor(name = "aeglo") {
    super(name);
    this.version(1).stores({ vaults: "id" });
  }
  async listIds(): Promise<string[]> {
    return (await this.vaults.toCollection().primaryKeys()).map((id) =>
      envelopeSchema.shape.id.parse(id),
    );
  }
  async list(): Promise<Envelope[]> {
    return (await this.vaults.toArray()).map((v) => envelopeSchema.parse(v));
  }
  async save(envelope: Envelope, expected?: Envelope): Promise<void> {
    const valid = envelopeSchema.parse(envelope);
    await this.transaction("rw", this.vaults, async () => {
      const existing = await this.vaults.get(valid.id);
      if (
        expected !== undefined &&
        (!existing || !sameEnvelopeVersion(existing, expected))
      )
        throw new Error("Vault changed in another operation. Unlock again.");
      if (expected === undefined && existing)
        throw new Error("A vault with this ID already exists.");
      await this.vaults.put(valid);
    });
  }
}

export function sameEnvelopeVersion(
  current: Envelope,
  expected: Envelope,
): boolean {
  return (
    current.id === expected.id &&
    current.revision === expected.revision &&
    current.wrappedKey.iv === expected.wrappedKey.iv &&
    current.wrappedKey.ciphertext === expected.wrappedKey.ciphertext &&
    current.data.iv === expected.data.iv &&
    current.data.ciphertext === expected.data.ciphertext &&
    current.wrappedKey.ciphertext === expected.wrappedKey.ciphertext &&
    JSON.stringify(current.kdf) === JSON.stringify(expected.kdf)
  );
}
