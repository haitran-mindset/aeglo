import { z } from "zod";
import { buildImportedItem, sourceDate, type ImportPreview } from "./shared";
import type { Item } from "../schema";
const string = z.string().max(100000).nullable().optional();
const folders = z
  .array(z.object({ id: z.string().max(100), name: z.string().max(100) }))
  .max(10000)
  .default([]);
const schema = z
  .object({
    encrypted: z.boolean().optional(),
    folders,
    collections: folders,
    organizationId: z.string().nullable().optional(),
    items: z
      .array(
        z
          .object({
            type: z.number().int(),
            name: z.string().min(1).max(500),
            notes: string,
            favorite: z.boolean().optional(),
            folderId: z.string().nullable().optional(),
            collectionIds: z.array(z.string()).max(50).optional(),
            creationDate: string,
            revisionDate: string,
            deletedDate: string,
            fields: z
              .array(
                z.object({
                  name: string,
                  value: string,
                  type: z.number().int().min(0).max(3).optional(),
                  linkedId: z.number().nullable().optional(),
                }),
              )
              .max(100)
              .optional(),
            login: z
              .object({
                username: string,
                password: string,
                totp: string,
                uris: z
                  .array(z.object({ uri: string }))
                  .max(30)
                  .optional(),
                fido2Credentials: z.array(z.unknown()).max(100).optional(),
              })
              .nullable()
              .optional(),
            card: z
              .object({
                cardholderName: string,
                number: string,
                expMonth: string,
                expYear: string,
                code: string,
                brand: string,
              })
              .strict()
              .nullable()
              .optional(),
            identity: z
              .record(z.string(), z.string().max(100000).nullable())
              .nullable()
              .optional(),
            attachments: z.array(z.unknown()).optional(),
            passwordHistory: z.array(z.unknown()).nullable().optional(),
          })
          .passthrough(),
      )
      .max(10000),
  })
  .strict();
export function importBitwarden(value: unknown): ImportPreview {
  if (
    value &&
    typeof value === "object" &&
    "encrypted" in value &&
    value.encrypted !== false
  )
    throw new Error(
      "Encrypted Bitwarden exports are not supported. Export an unencrypted JSON locally first.",
    );
  const result = schema.safeParse(value);
  if (!result.success)
    throw new Error(
      "Unsupported or malformed Bitwarden JSON. No items were imported.",
    );
  const source = result.data,
    warnings: string[] = [],
    items: Item[] = [];
  const folderNames = new Map(source.folders.map((f) => [f.id, f.name])),
    collections = new Map(source.collections.map((c) => [c.id, c.name]));
  let skipped = 0;
  source.items.forEach((entry, index) => {
    if (![1, 2, 3, 4].includes(entry.type)) {
      skipped++;
      warnings.push(
        `Item ${index + 1}: unsupported Bitwarden item type excluded.`,
      );
      return;
    }
    const fields: Item["fields"] = (entry.fields ?? []).map((f, n) => ({
      name: f.name || `Custom field ${n + 1}`,
      value:
        f.type === 3 && f.linkedId != null
          ? `Bitwarden linked field ID: ${f.linkedId}`
          : (f.value ?? ""),
      kind: f.type === 1 ? "secret" : "text",
    }));
    if (entry.fields?.some((f) => f.type === 3))
      warnings.push(
        `Item ${index + 1}: linked custom fields were retained as source references, not resolved links.`,
      );
    const add = (
      name: string,
      value: string | null | undefined,
      kind: Item["fields"][number]["kind"] = "text",
    ) => {
      if (value !== null && value !== undefined && value !== "")
        fields.push({ name, value, kind });
    };
    if (entry.type === 3 && entry.card) {
      const card = entry.card;
      add("Cardholder", card.cardholderName);
      add("Card number", card.number, "secret");
      add("CVV", card.code, "secret");
      add("Issuer", card.brand);
      if (
        card.expMonth &&
        card.expYear &&
        /^(?:[1-9]|0[1-9]|1[0-2])$/.test(card.expMonth) &&
        /^\d{4}$/.test(card.expYear)
      )
        add(
          "Expiration month (YYYY-MM)",
          `${card.expYear}-${card.expMonth.padStart(2, "0")}`,
        );
      else {
        add("Expiration month", card.expMonth);
        add("Expiration year", card.expYear);
        if (card.expMonth || card.expYear)
          warnings.push(
            `Item ${index + 1}: nonstandard card expiry retained in separate fields.`,
          );
      }
    }
    if (entry.type === 4 && entry.identity) {
      const identity = entry.identity;
      add(
        "Full name",
        [identity.firstName, identity.middleName, identity.lastName]
          .filter(Boolean)
          .join(" "),
      );
      add(
        "Address",
        [identity.address1, identity.address2, identity.address3]
          .filter(Boolean)
          .join("\n"),
      );
      const names: Record<string, [string, "text" | "secret"]> = {
        title: ["Title", "text"],
        email: ["Email", "text"],
        phone: ["Phone", "text"],
        company: ["Company", "text"],
        city: ["City", "text"],
        state: ["State", "text"],
        postalCode: ["Postal code", "text"],
        country: ["Country", "text"],
        ssn: ["Identity number", "secret"],
        passportNumber: ["Passport number", "secret"],
        licenseNumber: ["License number", "secret"],
        username: ["Username", "text"],
      };
      for (const [key, value] of Object.entries(identity)) {
        if (
          [
            "firstName",
            "middleName",
            "lastName",
            "address1",
            "address2",
            "address3",
          ].includes(key)
        )
          continue;
        const mapped = Object.hasOwn(names, key) ? names[key] : undefined;
        add(mapped?.[0] ?? key, value, mapped?.[1] ?? "secret");
      }
    }
    if (entry.login?.fido2Credentials?.length)
      warnings.push(
        `Item ${index + 1}: passkeys are not imported; only supported login fields are included.`,
      );
    if (entry.attachments?.length)
      warnings.push(`Item ${index + 1}: attachments are not imported.`);
    if (entry.passwordHistory?.length)
      warnings.push(
        `Item ${index + 1}: source password history is not imported.`,
      );
    const createdAt = sourceDate(entry.creationDate, Date.now()),
      updatedAt = sourceDate(entry.revisionDate, createdAt);
    const folder = entry.folderId ? folderNames.get(entry.folderId) : "";
    if (entry.folderId && !folder)
      warnings.push(
        `Item ${index + 1}: its source folder was not present in the export.`,
      );
    const tags = (entry.collectionIds ?? [])
      .map((id) => collections.get(id))
      .filter((name): name is string => !!name);
    items.push(
      buildImportedItem(
        {
          type:
            entry.type === 1
              ? "login"
              : entry.type === 2
                ? "note"
                : entry.type === 3
                  ? "card"
                  : "identity",
          title: entry.name,
          notes: entry.notes ?? "",
          favorite: entry.favorite ?? false,
          folder: folder ?? "",
          tags,
          fields,
          username: entry.login?.username ?? "",
          password: entry.login?.password ?? "",
          totp: entry.login?.totp ?? "",
          urls: (entry.login?.uris ?? [])
            .map((u) => u.uri ?? "")
            .filter(Boolean),
          createdAt,
          updatedAt,
          status: entry.deletedDate ? "trash" : "active",
        },
        warnings,
        index,
      ),
    );
  });
  return { format: "Bitwarden JSON", items, skipped, warnings };
}
