import { z } from "zod";
import { itemSchema, MAX_FILE_BYTES, type Item } from "./schema";
import {
  buildImportedItem,
  sourceDate,
  type ImportPreview,
} from "./imports/shared";
import { importBitwarden } from "./imports/bitwarden";
export type { ImportPreview } from "./imports/shared";
function checkSize(raw: string) {
  if (new TextEncoder().encode(raw).length > MAX_FILE_BYTES)
    throw new Error("Import exceeds 20 MiB limit");
}
export function parseCsv(raw: string): string[][] {
  checkSize(raw);
  raw = raw.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    quoted = false,
    closed = false;
  const field = () => {
    row.push(value);
    value = "";
    closed = false;
  };
  const finish = () => {
    field();
    if (row.some(Boolean)) rows.push(row);
    row = [];
    if (rows.length > 10001) throw new Error("Import exceeds 10,000 rows");
  };
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i]!;
    if (quoted) {
      if (c === '"') {
        if (raw[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else value += c;
    } else if (c === ",") field();
    else if (c === "\r" || c === "\n") {
      if (c === "\r" && raw[i + 1] === "\n") i++;
      finish();
    } else if (closed) {
      if (c !== " " && c !== "\t")
        throw new Error(
          "Malformed CSV: unexpected characters after a quoted field.",
        );
    } else if (c === '"') {
      if (value) throw new Error("Malformed CSV quote");
      quoted = true;
    } else value += c;
  }
  if (quoted) throw new Error("Unclosed CSV quote");
  finish();
  return rows;
}
export function parseImport(
  raw: string,
  mapping?: Record<string, string>,
): ImportPreview {
  checkSize(raw);
  raw = raw.replace(/^\uFEFF/, "");
  if (raw.trimStart().startsWith("{") || raw.trimStart().startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("Malformed JSON. No items were imported.");
    }
    if (Array.isArray(parsed)) {
      const result = z.array(itemSchema).max(10000).safeParse(parsed);
      if (!result.success)
        throw new Error("Invalid Aeglo JSON. No items were imported.");
      const warnings: string[] = [];
      return {
        format: "Aeglo JSON",
        items: result.data.map((item, index) =>
          buildImportedItem(item, warnings, index),
        ),
        skipped: 0,
        warnings,
      };
    }
    return importBitwarden(parsed);
  }
  const [headers, ...rows] = parseCsv(raw);
  if (!headers) throw new Error("Import is empty");
  const normalized = headers.map((h) => h.trim().toLowerCase());
  if (
    normalized.some((h) => !h) ||
    new Set(normalized).size !== normalized.length
  )
    throw new Error("CSV headers must be unique and nonempty.");
  if (rows.some((row) => row.length !== headers.length))
    throw new Error("CSV row does not match the header column count.");
  const aliases: Record<string, string[]> = {
    title: ["name", "title"],
    username: ["username", "login_username", "login username"],
    password: ["password", "login_password", "login password"],
    urls: ["url", "website", "login_uri", "login uri"],
    notes: ["notes", "note"],
    totp: ["otpauth", "totp", "login_totp", "one-time password"],
    favorite: ["favorite", "favorite status"],
    archived: ["archived", "archived status"],
    tags: ["tags"],
    folder: ["folder"],
    type: ["type"],
  };
  const indexes = new Map<string, number>();
  for (const key of Object.keys(aliases)) {
    const chosen = mapping?.[key];
    if (chosen && !normalized.includes(chosen.trim().toLowerCase()))
      throw new Error("A mapped CSV column was not found.");
    indexes.set(
      key,
      chosen
        ? normalized.indexOf(chosen.trim().toLowerCase())
        : normalized.findIndex((h) => aliases[key]!.includes(h)),
    );
  }
  const get = (row: string[], key: string) =>
    row[indexes.get(key) ?? normalized.indexOf(key)] ?? "";
  if ((indexes.get("password") ?? -1) < 0)
    throw new Error(
      "CSV must contain a password column. Use field mapping for custom headers.",
    );
  const bitwarden = normalized.includes("login_password"),
    onePassword =
      normalized.includes("one-time password") ||
      normalized.includes("otpauth"),
    firefox = normalized.includes("timepasswordchanged");
  const format = bitwarden
    ? "Bitwarden CSV"
    : onePassword
      ? "1Password CSV"
      : firefox
        ? "Firefox CSV"
        : "Password CSV";
  const warnings: string[] = [],
    items: Item[] = [];
  let skipped = 0;
  rows.forEach((row, index) => {
    const type = get(row, "type").toLowerCase();
    if (type && !["login", "password", "note", "secure note"].includes(type)) {
      skipped++;
      warnings.push(`Row ${index + 2}: unsupported CSV item type excluded.`);
      return;
    }
    const fields: Item["fields"] = [];
    const csvFields = row[normalized.indexOf("fields")] ?? "";
    if (csvFields) {
      for (const line of csvFields.split(/\r?\n/)) {
        if (!line) continue;
        const colon = line.indexOf(":");
        fields.push({
          name:
            colon > 0
              ? line.slice(0, colon).trim()
              : `Source field ${fields.length + 1}`,
          value: colon > 0 ? line.slice(colon + 1).trimStart() : line,
          kind: "secret",
        });
      }
      warnings.push(
        `Row ${index + 2}: CSV custom fields are retained as secret text; use JSON to preserve their source types.`,
      );
    }
    const bool = (key: string) => {
      const value = get(row, key).toLowerCase();
      if (!["", "0", "1", "false", "true", "no", "yes"].includes(value))
        throw new Error(`Row ${index + 2}: invalid ${key} flag.`);
      return ["1", "true", "yes"].includes(value);
    };
    const now = Date.now(),
      createdAt = sourceDate(get(row, "timecreated"), now),
      updatedAt = sourceDate(get(row, "timepasswordchanged"), createdAt),
      lastUsedAt = sourceDate(get(row, "timelastused"), 0);
    items.push(
      buildImportedItem(
        {
          type: ["note", "secure note"].includes(type) ? "note" : "login",
          title: get(row, "title") || get(row, "urls") || "Imported login",
          username: get(row, "username"),
          password: get(row, "password"),
          urls: get(row, "urls") ? [get(row, "urls")] : [],
          totp: get(row, "totp"),
          notes: get(row, "notes"),
          favorite: bool("favorite"),
          status: bool("archived") ? "archived" : "active",
          folder: get(row, "folder"),
          tags: get(row, "tags")
            .split(/[,;]/)
            .map((t) => t.trim())
            .filter(Boolean),
          fields,
          createdAt,
          updatedAt,
          lastUsedAt,
        },
        warnings,
        index,
      ),
    );
  });
  return { format, items, skipped, warnings };
}
export function exportCsv(items: Item[]): string {
  const cell = (value: string) =>
    `"${(/^[\s]*[=+\-@\t\r]/.test(value) ? "'" + value : value).replaceAll('"', '""')}"`;
  return [
    ["name", "url", "username", "password", "notes"],
    ...items
      .filter((i) => i.type === "login")
      .map((i) => [i.title, i.urls[0] ?? "", i.username, i.password, i.notes]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
