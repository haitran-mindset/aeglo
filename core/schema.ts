import { z } from "zod";

export const itemTypes = [
  "login",
  "note",
  "card",
  "identity",
  "developer",
  "wifi",
  "license",
  "custom",
  "authenticator",
] as const;
export type ItemType = (typeof itemTypes)[number];
const text = z.string().max(100_000);
export const inputMappingSchema = z
  .object({
    by: z.enum(["id", "name"]),
    value: z.string().min(1, "Enter the exact input name or id.").max(200),
  })
  .strict();
const httpsOriginSchema = z
  .string()
  .max(2000)
  .refine((value) => {
    try {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        url.origin === value &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  }, "Mapping requires an exact HTTPS origin without a path.");
export const autofillMappingSchema = z
  .object({
    origin: httpsOriginSchema,
    username: inputMappingSchema.optional(),
    password: inputMappingSchema.optional(),
  })
  .strict()
  .refine(
    (value) => !!value.username || !!value.password,
    "Configure at least one input or remove this mapping.",
  );
export const fieldSchema = z
  .object({
    name: z.string().min(1).max(100),
    value: text,
    autofillMappings: z
      .array(inputMappingSchema.extend({ origin: httpsOriginSchema }).strict())
      .max(30)
      .optional(),
    kind: z.enum(["text", "secret", "url", "date"]).default("text"),
  })
  .strict();
export type AutofillMapping = z.infer<typeof autofillMappingSchema>;
const itemBaseSchema = z
  .object({
    id: z.uuid(),
    type: z.enum(itemTypes),
    title: z.string().min(1).max(500),
    username: text.default(""),
    password: text.default(""),
    urls: z
      .array(
        z
          .url()
          .max(2000)
          .refine((value) => {
            const url = new URL(value);
            return (
              ["https:", "http:"].includes(url.protocol) &&
              !url.username &&
              !url.password
            );
          }, "Use an HTTP(S) website URL without embedded credentials"),
      )
      .max(30)
      .default([]),
    disabledLoginFields: z
      .array(z.enum(["username", "password"]))
      .max(2)
      .optional(),
    autofillMappings: z.array(autofillMappingSchema).max(30).optional(),
    notes: text.default(""),
    fields: z.array(fieldSchema).max(100).default([]),
    tags: z.array(z.string().max(100)).max(50).default([]),
    folder: z.string().max(100).default(""),
    favorite: z.boolean().default(false),
    status: z.enum(["active", "archived", "trash"]).default("active"),
    totp: z.string().max(2000).default(""),
    createdAt: z.number().int().nonnegative(),
    updatedAt: z.number().int().nonnegative(),
    lastUsedAt: z.number().int().nonnegative().default(0),
    trashedAt: z.number().int().nonnegative().optional(),
    templateId: z.uuid().optional(),
    templateName: z.string().min(1).max(100).optional(),
  })
  .strict();
function validateItem(
  item: z.infer<typeof itemBaseSchema>,
  ctx: z.RefinementCtx,
) {
  if (item.type === "developer") {
    const json = item.fields.find(
      (field) => field.name === "JSON secrets",
    )?.value;
    if (json) {
      try {
        JSON.parse(json);
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["fields"],
          message: "JSON secrets must contain valid JSON.",
        });
      }
    }
  }
  const mappings = item.autofillMappings ?? [];
  if (mappings.length && item.type !== "login")
    ctx.addIssue({
      code: "custom",
      path: ["autofillMappings"],
      message: "Manual autofill mappings are only supported for logins.",
    });
  if (
    new Set(mappings.map((mapping) => mapping.origin)).size !== mappings.length
  )
    ctx.addIssue({
      code: "custom",
      path: ["autofillMappings"],
      message: "Only one mapping per website is allowed.",
    });
  const origins = new Set(
    item.urls.flatMap((value) => {
      try {
        return [new URL(value).origin];
      } catch {
        return [];
      }
    }),
  );
  for (const field of item.fields) {
    const rules = field.autofillMappings ?? [];
    if (
      new Set(rules.map((rule) => rule.origin)).size !== rules.length ||
      rules.some((rule) => !origins.has(rule.origin))
    )
      ctx.addIssue({
        code: "custom",
        path: ["fields"],
        message:
          "Each custom field requires unique matching rules for saved HTTPS websites.",
      });
  }
  if (mappings.some((mapping) => !origins.has(mapping.origin)))
    ctx.addIssue({
      code: "custom",
      path: ["autofillMappings"],
      message:
        "Each mapping website must be present in this item's Website URLs.",
    });
}
export const itemSnapshotSchema = itemBaseSchema.superRefine(validateItem);
export const versionChanges = [
  "password",
  "totp",
  "websites",
  "fields",
  "organization",
  "title",
  "notes",
  "type",
  "favorite",
  "template",
] as const;
export const itemVersionSchema = z
  .object({
    id: z.uuid(),
    at: z.number().int().nonnegative().max(8_640_000_000_000_000),
    changes: z.array(z.enum(versionChanges)).min(1).max(10),
    snapshot: itemSnapshotSchema,
  })
  .strict();
export type ItemVersion = z.infer<typeof itemVersionSchema>;
export const itemSchema = itemBaseSchema
  .extend({ history: z.array(itemVersionSchema).max(20).optional() })
  .superRefine((item, ctx) => {
    validateItem(item, ctx);
    if (
      new Set(item.history?.map((version) => version.id)).size !==
      (item.history?.length ?? 0)
    )
      ctx.addIssue({
        code: "custom",
        path: ["history"],
        message: "Duplicate version IDs",
      });
  });
export const itemTemplateSchema = z
  .object({
    id: z.uuid(),
    name: z.string().trim().min(1).max(100),
    fields: z
      .array(fieldSchema.pick({ name: true, kind: true }).strict())
      .min(1)
      .max(50),
  })
  .strict()
  .superRefine((template, ctx) => {
    const names = template.fields.map((field) =>
      field.name.trim().toLowerCase(),
    );
    if (names.some((name) => !name) || new Set(names).size !== names.length)
      ctx.addIssue({
        code: "custom",
        path: ["fields"],
        message: "Use unique, nonempty field names.",
      });
  });
export type ItemTemplate = z.infer<typeof itemTemplateSchema>;

export type Item = z.infer<typeof itemSchema>;
export const preferencesSchema = z
  .object({
    historyLimit: z
      .union([z.literal(5), z.literal(10), z.literal(20)])
      .default(10),
    historyRetentionDays: z
      .union([z.literal(30), z.literal(90), z.literal(180)])
      .default(90),
    lastBackupRequestedAt: z.number().int().nonnegative().default(0),
    defaultView: z
      .enum(["vault", "generator", "security", "settings"])
      .default("vault"),
    defaultCategory: z.enum(["all", ...itemTypes]).default("all"),
    dateFormat: z.enum(["locale", "iso"]).default("locale"),
    theme: z.enum(["light", "dark", "system"]).default("system"),
    autoLockMinutes: z.number().int().min(1).max(60).default(10),
    lockOnIdle: z.boolean().default(true),
    sort: z.enum(["updated", "title", "created"]).default("updated"),
    autofill: z.boolean().default(true),
    autosave: z.boolean().default(true),
    ignoredOrigins: z.array(z.string().max(2000)).max(500).default([]),
  })
  .strict();
export type Preferences = z.infer<typeof preferencesSchema>;
export const activityKinds = [
  "vault-created",
  "vault-unlocked",
  "vault-updated",
  "verification-succeeded",
  "export-requested",
  "backup-requested",
  "integrity-checked",
  "password-changed",
  "items-deleted",
  "autofill-completed",
  "version-restored",
  "retention-cleanup",
  "template-saved",
  "template-deleted",
] as const;
export const activitySchema = z
  .object({ kind: z.enum(activityKinds), at: z.number().int().nonnegative() })
  .strict();
export type SecurityActivity = z.infer<typeof activitySchema>;
export const vaultDataSchema = z
  .object({
    version: z.literal(1),
    name: z.string().min(1).max(100),
    items: z.array(itemSchema).max(10000),
    preferences: preferencesSchema,
    activity: z.array(activitySchema).max(200).optional(),
    templates: z.array(itemTemplateSchema).max(50).optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (
      new Set(v.templates?.map((template) => template.id)).size !==
      (v.templates?.length ?? 0)
    )
      ctx.addIssue({
        code: "custom",
        path: ["templates"],
        message: "Duplicate template IDs",
      });
    if (new Set(v.items.map((i) => i.id)).size !== v.items.length)
      ctx.addIssue({ code: "custom", message: "Duplicate item IDs" });
  });
export type VaultData = z.infer<typeof vaultDataSchema>;
export const kdfSchema = z
  .object({
    algorithm: z.literal("argon2id"),
    version: z.literal(19),
    memory: z.number().int().min(65536).max(131072),
    iterations: z.number().int().min(3).max(6),
    parallelism: z.literal(1),
    salt: z.string().regex(/^[A-Za-z0-9+/]{22}==$/),
  })
  .strict();
const cipherSchema = z
  .object({
    iv: z.string().regex(/^[A-Za-z0-9+/]{16}$/),
    ciphertext: z
      .string()
      .min(24)
      .max(28_000_000)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  })
  .strict();
export const envelopeSchema = z
  .object({
    format: z.literal("aeglo"),
    version: z.literal(1),
    id: z.uuid(),
    revision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    kdf: kdfSchema,
    wrappedKey: cipherSchema,
    data: cipherSchema,
  })
  .strict();
export type Envelope = z.infer<typeof envelopeSchema>;
export type Cipher = z.infer<typeof cipherSchema>;
export type Kdf = z.infer<typeof kdfSchema>;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export function parseBackup(raw: string): Envelope {
  if (new TextEncoder().encode(raw).length > MAX_FILE_BYTES)
    throw new Error("Backup exceeds 20 MiB limit");
  return envelopeSchema.parse(JSON.parse(raw));
}
