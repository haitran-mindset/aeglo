import {
  itemSnapshotSchema,
  type Item,
  type ItemVersion,
  type VaultData,
} from "./schema";
export const DAY = 86400000;
export const TRASH_DAYS = 30;
export function changesBetween(
  before: Item,
  after: Item,
): ItemVersion["changes"] {
  const changes: ItemVersion["changes"] = [];
  const different = (keys: (keyof Item)[]) =>
    keys.some(
      (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
    );
  if (different(["password"])) changes.push("password");
  if (different(["totp"])) changes.push("totp");
  if (different(["urls", "autofillMappings"])) changes.push("websites");
  if (different(["fields", "disabledLoginFields"])) changes.push("fields");
  if (different(["folder", "tags"])) changes.push("organization");
  if (different(["title", "username"])) changes.push("title");
  if (different(["notes"])) changes.push("notes");
  if (different(["type"])) changes.push("type");
  if (different(["favorite"])) changes.push("favorite");
  if (different(["templateId", "templateName"])) changes.push("template");
  return changes;
}
export function versionedItem(
  before: Item | undefined,
  after: Item,
  now: number,
): Item {
  if (!before) return after;
  const changes = changesBetween(before, after);
  const history = before.history ?? [];
  if (!changes.length) return { ...after, history: before.history };
  const { history: ignored, ...snapshot } = before;
  void ignored;
  return {
    ...after,
    history: [
      ...history,
      {
        id: crypto.randomUUID(),
        at: now,
        changes,
        snapshot: itemSnapshotSchema.parse(snapshot),
      },
    ].slice(-20),
  };
}
export function retainVault(data: VaultData, now: number): VaultData {
  const cutoff = now - data.preferences.historyRetentionDays * DAY;
  const items = data.items.flatMap((item) => {
    const trashedAt =
      item.status === "trash" ? (item.trashedAt ?? item.updatedAt) : undefined;
    if (trashedAt !== undefined && now - trashedAt >= TRASH_DAYS * DAY)
      return [];
    const history = item.history
      ?.filter((version) => version.at >= cutoff)
      .slice(-data.preferences.historyLimit);
    return [
      {
        ...item,
        ...(item.status === "trash" ? { trashedAt } : {}),
        ...(item.history ? { history } : {}),
      },
    ];
  });
  return { ...data, items };
}

// Merge reusable definitions without changing destination templates or dropping
// fields from imported instances. Definitions with colliding IDs/names get new identities.
export function mergeTemplates(
  target: VaultData,
  source: VaultData,
): { templates: NonNullable<VaultData["templates"]>; items: Item[] } {
  const templates = [...(target.templates ?? [])];
  const remap = new Map<string, { id: string; name: string }>();
  for (const template of source.templates ?? []) {
    const existing = templates.find((entry) => entry.id === template.id);
    if (existing && JSON.stringify(existing) === JSON.stringify(template)) {
      remap.set(template.id, existing);
      continue;
    }
    let name = template.name,
      count = 1;
    while (
      templates.some((entry) => entry.name.toLowerCase() === name.toLowerCase())
    ) {
      const suffix = ` (imported ${count++})`;
      name = template.name.slice(0, 100 - suffix.length) + suffix;
    }
    const copy = {
      ...template,
      id: existing ? crypto.randomUUID() : template.id,
      name,
    };
    templates.push(copy);
    remap.set(template.id, copy);
  }
  const items = source.items.map((item) => {
    const template = item.templateId ? remap.get(item.templateId) : undefined;
    return template
      ? { ...item, templateId: template.id, templateName: template.name }
      : item;
  });
  return { templates, items };
}
