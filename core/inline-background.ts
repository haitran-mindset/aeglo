import { customFillFields } from "./field-targets";
import { z } from "zod";
import { browser } from "wxt/browser";
import { VaultError, type VaultService } from "./vault-service";
import { executeGuardedFill } from "./browser-fill";
import { matchesOrigin } from "./security";
import type { Response } from "./messages";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("inline-open") }).strict(),
  z.object({ action: z.literal("inline-list"), context: z.uuid() }).strict(),
  z
    .object({
      action: z.literal("inline-fill"),
      context: z.uuid(),
      id: z.uuid(),
    })
    .strict(),
  z.object({ action: z.literal("inline-popup"), context: z.uuid() }).strict(),
]);
type Sender = Parameters<
  Parameters<typeof browser.runtime.onMessage.addListener>[0]
>[1];
type Context = {
  tabId: number;
  origin: string;
  url: string;
  documentId: string;
  session: string | null;
  expires: number;
  frameDocumentId?: string;
};
export function createInlineHandler(service: VaultService) {
  const contexts = new Map<string, Context>();
  return {
    clear() {
      contexts.clear();
    },
    async handle(raw: unknown, sender: Sender): Promise<Response | null> {
      const parsed = schema.safeParse(raw);
      if (!parsed.success) return null;
      const req = parsed.data;
      if (
        sender.id !== browser.runtime.id ||
        sender.tab?.id === undefined ||
        !sender.documentId
      )
        throw new VaultError("Unauthorized inline request.");
      for (const [key, value] of contexts)
        if (value.expires <= Date.now()) contexts.delete(key);
      const tab = await browser.tabs.get(sender.tab.id);
      if (!tab.active || !tab.url?.startsWith("https:"))
        throw new VaultError("Open an HTTPS website to use autofill.");
      if (req.action === "inline-open") {
        if (sender.frameId !== 0 || sender.url !== tab.url)
          throw new VaultError("Website changed.");
        const origin = new URL(tab.url).origin;
        if (!(await browser.permissions.contains({ origins: [origin + "/*"] })))
          throw new VaultError("Enable Aeglo on this site first.");
        // One context per top document. Tokens are not credentials and expire quickly.
        for (const [key, value] of contexts)
          if (value.tabId === tab.id) contexts.delete(key);
        const context = crypto.randomUUID();
        if (contexts.size >= 20) contexts.delete(contexts.keys().next().value!);
        contexts.set(context, {
          tabId: tab.id!,
          origin,
          url: tab.url,
          documentId: sender.documentId,
          session: service.status().sessionToken,
          expires: Date.now() + 120000,
        });
        return { ok: true, value: { context } };
      }
      const url = new URL(sender.url ?? "https://invalid.invalid");
      const expected = new URL(browser.runtime.getURL("/"));
      if (
        url.protocol !== expected.protocol ||
        url.host !== expected.host ||
        url.pathname !== "/inline.html" ||
        !sender.frameId
      )
        throw new VaultError("Unauthorized inline frame.");
      const context = contexts.get(req.context);
      if (
        !context ||
        context.tabId !== sender.tab.id ||
        context.url !== tab.url ||
        !matchesOrigin(context.origin, tab.url)
      )
        throw new VaultError(
          "Autofill menu expired. Focus the field and reopen it.",
        );
      if (
        context.frameDocumentId &&
        context.frameDocumentId !== sender.documentId
      )
        throw new VaultError("Autofill frame changed.");
      context.frameDocumentId = sender.documentId;
      if (req.action === "inline-popup") {
        await browser.action.openPopup({ windowId: tab.windowId });
        return { ok: true, value: null };
      }
      if (
        !context.session ||
        service.status().sessionToken !== context.session
      ) {
        if (req.action !== "inline-list")
          throw new VaultError(
            "Vault is locked or session changed. Reopen Aeglo.",
          );
        return {
          ok: true,
          value: { locked: true, items: [], origin: context.origin },
        };
      }
      const session = service.getSession();
      if (!session.data.preferences.autofill)
        throw new VaultError("Manual autofill is disabled in Settings.");
      const items = session.data.items.filter(
        (item) =>
          item.type === "login" &&
          item.status === "active" &&
          item.urls.some((url) => matchesOrigin(url, context.origin)),
      );
      if (req.action === "inline-list")
        return {
          ok: true,
          value: {
            locked: false,
            origin: context.origin,
            items: items.slice(0, 8).map(({ id, title }) => ({ id, title })),
            more: items.length > 8,
          },
        };
      const item = items.find((item) => item.id === req.id);
      if (!item) throw new VaultError("Login no longer matches this website.");
      const assertSession = () => {
        if (
          service.getSession() !== session ||
          !contexts.has(req.context) ||
          context.expires <= Date.now()
        )
          throw new VaultError("Session or menu changed.");
      };
      const count = await executeGuardedFill(
        context.tabId,
        context.origin,
        {
          mode: "login",
          customFields: customFillFields(item, context.origin),
          disabledLoginFields: item.disabledLoginFields,
          username: item.username,
          password: item.password,
          mapping: item.autofillMappings?.find(
            (mapping) => mapping.origin === context.origin,
          ),
          inlineContext: req.context,
        },
        assertSession,
        context.documentId,
      );
      if (!count)
        throw new VaultError(
          "No unambiguous login fields found. Open Aeglo to choose a field’s Name or ID.",
        );
      assertSession();
      contexts.delete(req.context);
      await service.saveItem(
        { ...item, lastUsedAt: Date.now() },
        "autofill-completed",
      );
      return { ok: true, value: { count } };
    },
  };
}
