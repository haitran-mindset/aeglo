import {
  retainVault,
  versionedItem,
  changesBetween,
  mergeTemplates,
} from "./item-lifecycle";
import {
  createEnvelope,
  authenticateVaultData,
  validateMasterPassword,
  rewrapEnvelope,
  unlockEnvelope,
  updateEnvelope,
} from "./crypto";
import { VaultDatabase, sameEnvelopeVersion } from "./database";
import {
  itemSchema,
  itemTemplateSchema,
  type ItemTemplate,
  parseBackup,
  preferencesSchema,
  vaultDataSchema,
  type Envelope,
  type Item,
  type Preferences,
  type VaultData,
  type SecurityActivity,
} from "./schema";
import { parseTotp } from "./totp";
export class VaultError extends Error {}
export type Snapshot = {
  vaults: { id: string }[];
  activeId: string | null;
  data: VaultData | null;
  expiresAt: number | null;
  sessionToken: string | null;
  revision: number | null;
};
export class VaultService {
  private session: {
    envelope: Envelope;
    key: CryptoKey;
    data: VaultData;
    expiresAt: number;
    token: string;
  } | null = null;
  private failures = 0;
  private nextAttempt = 0;
  constructor(
    readonly db = new VaultDatabase(),
    private now = () => Date.now(),
  ) {}
  lock(): void {
    this.session = null;
  }
  getSession() {
    if (!this.session || this.session.expiresAt <= this.now()) {
      this.lock();
      throw new VaultError("Vault is locked. Unlock to continue.");
    }
    return this.session;
  }
  touch(): void {
    const s = this.getSession();
    s.expiresAt = this.now() + s.data.preferences.autoLockMinutes * 60000;
  }
  status(): Pick<
    Snapshot,
    "activeId" | "sessionToken" | "revision" | "expiresAt"
  > {
    if (this.session && this.session.expiresAt <= this.now()) this.lock();
    return {
      activeId: this.session?.envelope.id ?? null,
      sessionToken: this.session?.token ?? null,
      revision: this.session?.envelope.revision ?? null,
      expiresAt: this.session?.expiresAt ?? null,
    };
  }
  async snapshot(): Promise<Snapshot> {
    const vaults = (await this.db.listIds()).map((id) => ({ id }));
    if (this.session && this.session.expiresAt <= this.now()) this.lock();
    return {
      vaults,
      sessionToken: this.session?.token ?? null,
      revision: this.session?.envelope.revision ?? null,
      activeId: this.session?.envelope.id ?? null,
      data: this.session ? structuredClone(this.session.data) : null,
      expiresAt: this.session?.expiresAt ?? null,
    };
  }
  async create(name: string, password: string): Promise<void> {
    const data = vaultDataSchema.parse({
      version: 1,
      name,
      items: [],
      preferences: preferencesSchema.parse({}),
      activity: [{ kind: "vault-created", at: this.now() }],
    });
    const result = await createEnvelope(password, data);
    await this.db.save(result.envelope);
    this.session = {
      token: crypto.randomUUID(),
      ...result,
      data,
      expiresAt: this.now() + data.preferences.autoLockMinutes * 60000,
    };
  }
  private throttle(): void {
    if (this.now() < this.nextAttempt)
      throw new VaultError("Too many attempts. Wait before trying again.");
  }
  private failed(): never {
    this.failures++;
    this.nextAttempt =
      this.now() + Math.min(60000, 1000 * 2 ** Math.min(this.failures - 1, 6));
    throw new VaultError("Password or vault data could not be verified.");
  }
  async unlock(id: string, password: string): Promise<void> {
    this.throttle();
    this.lock();
    const envelope = await this.db.vaults.get(id);
    if (!envelope) throw new VaultError("Vault not found.");
    try {
      const { key, data } = await unlockEnvelope(envelope, password);
      this.session = {
        token: crypto.randomUUID(),
        envelope,
        key,
        data,
        expiresAt: this.now() + data.preferences.autoLockMinutes * 60000,
      };
      this.failures = 0;
      this.nextAttempt = 0;
    } catch {
      this.failed();
    }
    await this.maintenance();
  }
  async verify(password: string): Promise<void> {
    this.throttle();
    const s = this.getSession();
    try {
      await unlockEnvelope(s.envelope, password);
    } catch {
      this.failed();
    }
    if (s !== this.getSession()) throw new VaultError("Session changed.");
    this.failures = 0;
    this.nextAttempt = 0;
  }
  private async commit(
    data: VaultData,
    kind: SecurityActivity["kind"] = "vault-updated",
  ): Promise<void> {
    data = retainVault(data, this.now());
    data = {
      ...data,
      activity: [...(data.activity ?? []), { kind, at: this.now() }].slice(
        -200,
      ),
    };

    const session = this.getSession();
    const envelope = await updateEnvelope(session.envelope, session.key, data);
    if (session !== this.getSession())
      throw new VaultError("Session changed. Unlock and retry.");
    await this.db.save(envelope, session.envelope);
    session.envelope = envelope;
    session.data = data;
    this.touch();
  }
  async maintenance(): Promise<void> {
    const data = this.getSession().data;
    const retained = retainVault(data, this.now());
    if (JSON.stringify(retained.items) !== JSON.stringify(data.items))
      await this.commit(retained, "retention-cleanup");
  }
  async saveTemplate(input: ItemTemplate): Promise<void> {
    const template = itemTemplateSchema.parse(input),
      session = this.getSession();
    const templates = session.data.templates ?? [];
    if (
      !templates.some((entry) => entry.id === template.id) &&
      templates.length >= 50
    )
      throw new VaultError("Template limit reached (50).");
    if (
      templates.some(
        (entry) =>
          entry.id !== template.id &&
          entry.name.toLowerCase() === template.name.toLowerCase(),
      )
    )
      throw new VaultError("A template with this name already exists.");
    await this.commit(
      {
        ...session.data,
        templates: templates.some((entry) => entry.id === template.id)
          ? templates.map((entry) =>
              entry.id === template.id ? template : entry,
            )
          : [...templates, template],
      },
      "template-saved",
    );
  }
  async deleteTemplate(id: string): Promise<void> {
    const session = this.getSession();
    await this.commit(
      {
        ...session.data,
        templates: (session.data.templates ?? []).filter(
          (entry) => entry.id !== id,
        ),
      },
      "template-deleted",
    );
  }
  async restoreVersion(
    id: string,
    versionId: string,
    password: string,
  ): Promise<void> {
    await this.verify(password);
    const session = this.getSession(),
      item = session.data.items.find((entry) => entry.id === id);
    if (!item || item.status === "trash")
      throw new VaultError(
        "Restore the item from Trash before restoring a version.",
      );
    const version = retainVault(session.data, this.now())
      .items.find((entry) => entry.id === id)
      ?.history?.find((entry) => entry.id === versionId);
    if (!version) throw new VaultError("Version expired or no longer exists.");
    const restored: Item = {
      ...version.snapshot,
      id: item.id,
      createdAt: item.createdAt,
      status: item.status,
      trashedAt: undefined,
      lastUsedAt: item.lastUsedAt,
      history: item.history,
    };
    if (!changesBetween(item, restored).length)
      throw new VaultError("This version already matches the current item.");
    await this.saveItem(restored, "version-restored");
  }
  async recordActivity(kind: SecurityActivity["kind"]): Promise<void> {
    await this.commit(this.getSession().data, kind);
  }
  async integrityCheck(): Promise<{
    checkedAt: number;
    items: number;
    bytes: number;
    revision: number;
  }> {
    const session = this.getSession();
    const persisted = await this.db.vaults.get(session.envelope.id);
    if (
      !persisted ||
      JSON.stringify(persisted) !== JSON.stringify(session.envelope)
    )
      throw new VaultError(
        "Stored vault changed. Lock and unlock before checking again.",
      );
    let data: VaultData;
    try {
      data = await authenticateVaultData(persisted, session.key);
    } catch {
      throw new VaultError(
        "Vault authentication failed. Keep your backup; do not overwrite the stored vault.",
      );
    }
    if (this.getSession() !== session) throw new VaultError("Session changed.");
    const result = {
      checkedAt: this.now(),
      items: data.items.length,
      bytes: new TextEncoder().encode(JSON.stringify(persisted)).length,
      revision: persisted.revision,
    };
    await this.recordActivity("integrity-checked");
    return result;
  }
  async saveItem(
    input: Item,
    activity: SecurityActivity["kind"] = "vault-updated",
  ): Promise<void> {
    let item = itemSchema.parse(input);
    if (item.totp) parseTotp(item.totp);
    const s = this.getSession(),
      existing = s.data.items.find((i) => i.id === item.id);
    item = versionedItem(
      existing,
      {
        ...item,
        createdAt: existing?.createdAt ?? this.now(),
        updatedAt: this.now(),
        trashedAt:
          item.status === "trash"
            ? existing?.status === "trash"
              ? (existing.trashedAt ?? existing.updatedAt)
              : this.now()
            : undefined,
      },
      this.now(),
    );
    if (!existing && s.data.items.length >= 10000)
      throw new VaultError("Vault item limit reached.");
    await this.commit(
      {
        ...s.data,
        items: existing
          ? s.data.items.map((i) => (i.id === item.id ? item : i))
          : [...s.data.items, item],
      },
      activity,
    );
  }
  async bulk(
    ids: string[],
    operation:
      "favorite" | "archive" | "trash" | "restore" | "delete" | "duplicate",
    password?: string,
  ): Promise<void> {
    await this.maintenance();
    const s = this.getSession(),
      selected = new Set(ids),
      now = this.now();
    if (
      operation === "delete" &&
      s.data.items.some((i) => selected.has(i.id) && i.status !== "trash")
    )
      throw new VaultError("Move items to trash before deleting permanently.");
    if (operation === "delete") {
      await this.verify(password ?? "");
      if (this.getSession() !== s) throw new VaultError("Session changed.");
    }
    let items = s.data.items.map((i) => {
      if (!selected.has(i.id)) return i;
      return versionedItem(
        i,
        {
          ...i,
          updatedAt: now,
          ...(operation === "favorite"
            ? { favorite: !i.favorite }
            : operation === "archive"
              ? { status: "archived" as const, trashedAt: undefined }
              : operation === "trash"
                ? {
                    status: "trash" as const,
                    trashedAt:
                      i.status === "trash" ? (i.trashedAt ?? i.updatedAt) : now,
                  }
                : operation === "restore"
                  ? { status: "active" as const, trashedAt: undefined }
                  : {}),
        },
        now,
      );
    });
    if (operation === "delete")
      items = items.filter((i) => !selected.has(i.id));
    if (operation === "duplicate")
      items = [
        ...items,
        ...s.data.items
          .filter((i) => selected.has(i.id))
          .map((i) => ({
            ...i,
            id: crypto.randomUUID(),
            title: `${i.title} (copy)`,
            createdAt: now,
            updatedAt: now,
          })),
      ];
    await this.commit(
      { ...s.data, items },
      operation === "delete" ? "items-deleted" : "vault-updated",
    );
  }
  async preferences(input: Preferences): Promise<void> {
    const s = this.getSession();
    await this.commit({
      ...s.data,
      preferences: preferencesSchema.parse(input),
    });
  }
  async rename(name: string): Promise<void> {
    const s = this.getSession();
    await this.commit(vaultDataSchema.parse({ ...s.data, name }));
  }
  async changePassword(current: string, replacement: string): Promise<void> {
    validateMasterPassword(replacement);
    await this.verify(current);
    const s = this.getSession();
    const rewrapped = await rewrapEnvelope(s.envelope, current, replacement);
    const updated = await updateEnvelope(rewrapped, s.key, {
      ...s.data,
      activity: [
        ...(s.data.activity ?? []),
        { kind: "password-changed" as const, at: this.now() },
      ].slice(-200),
    });
    if (s !== this.getSession()) throw new VaultError("Session changed.");
    await this.db.save(updated, s.envelope);
    this.lock();
  }
  async backup(password: string): Promise<string> {
    await this.verify(password);
    const s = this.getSession();
    await this.commit(
      {
        ...s.data,
        preferences: {
          ...s.data.preferences,
          lastBackupRequestedAt: this.now(),
        },
      },
      "backup-requested",
    );
    return JSON.stringify(this.getSession().envelope);
  }
  async previewBackup(
    raw: string,
    password: string,
  ): Promise<{ name: string; count: number }> {
    this.throttle();
    try {
      const { data } = await unlockEnvelope(parseBackup(raw), password);
      return { name: data.name, count: data.items.length };
    } catch {
      this.failed();
    }
  }
  async restore(
    raw: string,
    password: string,
    mode: "new" | "merge" | "replace",
    currentPassword?: string,
  ): Promise<void> {
    this.throttle();
    const source = parseBackup(raw);
    let opened: Awaited<ReturnType<typeof unlockEnvelope>>;
    try {
      opened = await unlockEnvelope(source, password);
    } catch {
      this.failed();
    }
    if (mode === "merge") {
      await this.verify(currentPassword ?? "");
      const s = this.getSession();
      const merged = mergeTemplates(s.data, opened.data);
      const items = [
        ...s.data.items,
        ...merged.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
      ];
      await this.commit(
        vaultDataSchema.parse({
          ...s.data,
          items,
          templates: merged.templates,
        }),
      );
    } else if (mode === "replace") {
      await this.verify(currentPassword ?? "");
      const s = this.getSession();
      await this.commit(opened.data);
      // Preserve the destination ID and key. The source remains independently encrypted.
      if (s !== this.session) throw new VaultError("Session changed.");
    } else {
      opened.data = retainVault(opened.data, this.now());
      const result = await createEnvelope(password, opened.data);
      await this.db.save(result.envelope);
      this.session = {
        token: crypto.randomUUID(),
        ...result,
        data: opened.data,
        expiresAt: this.now() + opened.data.preferences.autoLockMinutes * 60000,
      };
    }
  }
  async importItems(
    items: Item[],
    conflict: "skip" | "keep" | "update",
  ): Promise<number> {
    const s = this.getSession();
    const next = [...s.data.items];
    let count = 0;
    const fingerprint = (item: Item) =>
      JSON.stringify([
        item.type,
        item.title,
        item.username,
        item.urls[0] ?? "",
        item.type === "card"
          ? (
              item.fields.find((f) => f.name.toLowerCase() === "card number")
                ?.value ?? ""
            ).replace(/[\s-]/g, "")
          : item.type === "identity"
            ? (item.fields.find((f) => f.name.toLowerCase() === "email")
                ?.value ?? "")
            : "",
      ]);
    const known = new Map(
      next.flatMap((item, index) =>
        item.status === "trash" ? [] : [[fingerprint(item), index] as const],
      ),
    );
    for (const source of items) {
      const item = itemSchema.parse({ ...source, id: crypto.randomUUID() });
      if (item.totp) parseTotp(item.totp);
      const key = fingerprint(item),
        index = known.get(key);
      if (index !== undefined && conflict === "skip") continue;
      if (index !== undefined && conflict === "update") {
        const existing = next[index]!;
        next[index] = versionedItem(
          existing,
          {
            ...item,
            id: existing.id,
            createdAt: existing.createdAt,
            updatedAt: this.now(),
          },
          this.now(),
        );
      } else {
        known.set(key, next.length);
        next.push(item);
      }
      count++;
    }
    await this.commit(vaultDataSchema.parse({ ...s.data, items: next }));
    return count;
  }
  async move(ids: string[], targetId: string, password: string): Promise<void> {
    const s = this.getSession();
    if (targetId === s.envelope.id)
      throw new VaultError("Select a different vault.");
    const target = await this.db.vaults.get(targetId);
    if (!target) throw new VaultError("Destination vault not found.");
    const opened = await unlockEnvelope(target, password);
    const selected = new Set(ids),
      moving = s.data.items.filter((i) => selected.has(i.id));
    const templateIds = new Set(moving.map((item) => item.templateId));
    const merged = mergeTemplates(opened.data, {
      ...s.data,
      items: moving,
      templates: s.data.templates?.filter((template) =>
        templateIds.has(template.id),
      ),
    });
    const targetData = vaultDataSchema.parse({
      ...opened.data,
      templates: merged.templates,
      items: [
        ...opened.data.items,
        ...merged.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
      ],
    });
    const sourceData = {
      ...s.data,
      items: s.data.items.filter((i) => !selected.has(i.id)),
    };
    const retainedTarget = retainVault(targetData, this.now()),
      retainedSource = retainVault(sourceData, this.now());
    const nextTarget = await updateEnvelope(target, opened.key, retainedTarget),
      nextSource = await updateEnvelope(s.envelope, s.key, retainedSource);
    if (this.getSession() !== s) throw new VaultError("Session changed.");
    await this.db.transaction("rw", this.db.vaults, async () => {
      const storedTarget = await this.db.vaults.get(targetId),
        storedSource = await this.db.vaults.get(s.envelope.id);
      if (
        !storedTarget ||
        !storedSource ||
        !sameEnvelopeVersion(storedTarget, target) ||
        !sameEnvelopeVersion(storedSource, s.envelope)
      )
        throw new VaultError("Vault changed. Retry.");
      await this.db.vaults.bulkPut([nextTarget, nextSource]);
    });
    s.envelope = nextSource;
    s.data = retainedSource;
  }
  async deleteVault(password: string): Promise<void> {
    await this.verify(password);
    const s = this.getSession();
    await this.db.transaction("rw", this.db.vaults, async () => {
      const current = await this.db.vaults.get(s.envelope.id);
      if (!current || !sameEnvelopeVersion(current, s.envelope))
        throw new VaultError("Vault changed. Unlock again before deleting.");
      if (this.getSession() !== s) throw new VaultError("Session changed.");
      await this.db.vaults.delete(s.envelope.id);
    });
    if (this.session === s) this.lock();
  }
}
