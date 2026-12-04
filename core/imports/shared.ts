import { itemSchema, type Item } from "../schema";
import { parseTotp } from "../totp";
export type ImportPreview = {
  format: string;
  items: Item[];
  skipped: number;
  warnings: string[];
};
export function buildImportedItem(
  input: Partial<Item>,
  warnings: string[],
  index: number,
): Item {
  const urls: string[] = [],
    fields = [...(input.fields ?? [])];
  for (const value of input.urls ?? []) {
    let safe = false;
    try {
      const url = new URL(value);
      safe =
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password;
    } catch {
      /* preserve as a secret field */
    }
    if (safe) urls.push(value);
    else {
      fields.push({
        name: `Original URI ${fields.length + 1}`,
        value,
        kind: "secret",
      });
      warnings.push(
        `Item ${index + 1}: a non-web URI was preserved as a secret field; it cannot be opened or autofilled.`,
      );
    }
  }
  const parsed = itemSchema.safeParse({
    id: crypto.randomUUID(),
    type: "login",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...input,
    urls,
    fields,
  });
  if (!parsed.success)
    throw new Error(
      `Item ${index + 1}: invalid data or field limits exceeded. No items were imported.`,
    );
  if (parsed.data.totp) {
    try {
      parseTotp(parsed.data.totp);
    } catch {
      throw new Error(
        `Item ${index + 1}: invalid TOTP configuration. No items were imported.`,
      );
    }
  }
  return parsed.data;
}
export function sourceDate(
  value: string | number | null | undefined,
  fallback: number,
): number {
  if (value === null || value === undefined || value === "") return fallback;
  const time =
    typeof value === "number"
      ? value
      : /^\d+$/.test(value)
        ? Number(value)
        : Date.parse(value);
  if (!Number.isSafeInteger(time) || time < 0)
    throw new Error("Invalid source timestamp. No items were imported.");
  return time;
}
