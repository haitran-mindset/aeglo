import { z } from "zod";
import {
  itemSchema,
  preferencesSchema,
  autofillMappingSchema,
  itemTemplateSchema,
} from "./schema";
const password = z.string().max(1024),
  ids = z.array(z.uuid()).max(10000);
export const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("state") }).strict(),
  z.object({ action: z.literal("status") }).strict(),
  z.object({ action: z.literal("touch") }).strict(),
  z.object({ action: z.literal("lock") }).strict(),
  z
    .object({
      action: z.literal("create"),
      name: z.string().min(1).max(100),
      password,
    })
    .strict(),
  z.object({ action: z.literal("unlock"), id: z.uuid(), password }).strict(),
  z.object({ action: z.literal("save"), item: itemSchema }).strict(),
  z
    .object({
      action: z.literal("bulk"),
      ids,
      password: password.optional(),
      operation: z.enum([
        "favorite",
        "archive",
        "trash",
        "restore",
        "delete",
        "duplicate",
      ]),
    })
    .strict(),
  z
    .object({
      action: z.literal("preferences"),
      preferences: preferencesSchema,
    })
    .strict(),
  z
    .object({ action: z.literal("rename"), name: z.string().min(1).max(100) })
    .strict(),
  z
    .object({
      action: z.literal("change-password"),
      current: password,
      replacement: password,
    })
    .strict(),
  z.object({ action: z.literal("backup"), password }).strict(),
  z
    .object({
      action: z.literal("preview-backup"),
      raw: z.string().max(28_000_000),
      password,
    })
    .strict(),
  z
    .object({
      action: z.literal("restore"),
      raw: z.string().max(28_000_000),
      password,
      mode: z.enum(["new", "merge", "replace"]),
      currentPassword: password.optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal("import"),
      items: z.array(itemSchema).max(10000),
      conflict: z.enum(["skip", "keep", "update"]),
    })
    .strict(),
  z
    .object({
      action: z.literal("export"),
      password,
      format: z.enum(["json", "csv"]),
      ids: ids.optional(),
    })
    .strict(),
  z.object({ action: z.literal("delete-vault"), password }).strict(),
  z
    .object({ action: z.literal("move"), ids, targetId: z.uuid(), password })
    .strict(),
  z
    .object({ action: z.literal("verify-developer"), id: z.uuid(), password })
    .strict(),
  z.object({ action: z.literal("verify-totp-export"), password }).strict(),
  z.object({ action: z.literal("capture-tab-qr") }).strict(),
  z.object({ action: z.literal("integrity-check") }).strict(),
  z
    .object({
      action: z.literal("restore-version"),
      id: z.uuid(),
      versionId: z.uuid(),
      password,
    })
    .strict(),
  z
    .object({
      action: z.literal("save-template"),
      template: itemTemplateSchema,
    })
    .strict(),
  z.object({ action: z.literal("delete-template"), id: z.uuid() }).strict(),
  z.object({ action: z.literal("current-tab") }).strict(),
  z
    .object({
      action: z.literal("preview-mapping"),
      tabId: z.number().int().nonnegative(),
      mapping: autofillMappingSchema,
    })
    .strict(),
  z
    .object({
      action: z.literal("fill"),
      kind: z.enum(["login", "otp", "personal"]).default("login"),
      confirmed: z.boolean().default(false),
      id: z.uuid(),
      tabId: z.number().int().nonnegative(),
      origin: z.string().max(2000),
    })
    .strict(),
  z
    .object({
      action: z.literal("fill-generated"),
      password: z.string().min(1).max(1024),
      tabId: z.number().int().nonnegative(),
      origin: z.string().max(2000),
    })
    .strict(),
  z
    .object({ action: z.literal("enable-site"), origin: z.string().max(2000) })
    .strict(),
  z.object({ action: z.literal("pending") }).strict(),
  z
    .object({
      action: z.literal("dismiss-capture"),
      ignore: z.boolean().default(false),
    })
    .strict(),
  z
    .object({
      action: z.literal("save-capture"),
      title: z.string().min(1).max(500),
      updateId: z.uuid().optional(),
    })
    .strict(),
]);
export type Request = z.input<typeof requestSchema>;
export type Response<T = unknown> =
  { ok: true; value: T } | { ok: false; error: string };
export function isTrustedView(
  sender: { id?: string; url?: string; frameId?: number },
  extensionId: string,
  root: string,
): boolean {
  if (
    sender.id !== extensionId ||
    (sender.frameId !== undefined && sender.frameId !== 0) ||
    !sender.url
  )
    return false;
  try {
    const url = new URL(sender.url);
    const expected = new URL(root);
    return (
      url.protocol === expected.protocol &&
      url.host === expected.host &&
      [
        "/popup.html",
        "/vault.html",
        "/options.html",
        "/sidepanel.html",
      ].includes(url.pathname)
    );
  } catch {
    return false;
  }
}
