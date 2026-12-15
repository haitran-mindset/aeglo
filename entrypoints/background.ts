import { customFillFields } from "../core/field-targets";
import { createInlineHandler } from "../core/inline-background";
import { defineBackground } from "wxt/utils/define-background";
import { browser } from "wxt/browser";
import { z } from "zod";
import { VaultService, VaultError } from "../core/vault-service";
import { requestSchema, isTrustedView, type Response } from "../core/messages";
import { exportCsv } from "../core/portability";
import { matchesOrigin } from "../core/security";
import { type FillPayload } from "../core/autofill";
import { executeGuardedFill } from "../core/browser-fill";
import { totp } from "../core/totp";
import { itemSchema } from "../core/schema";

export default defineBackground(() => {
  const service = new VaultService();
  const inline = createInlineHandler(service);
  const views = new Set<{ postMessage: (value: unknown) => void }>();
  let announcedToken: string | null = null;
  const invalidate = () => {
    let token: string | null = null;
    try {
      token = service.getSession().token;
    } catch {
      /* locked */
    }
    if (token === announcedToken) return;
    announcedToken = token;
    usernames.clear();
    inline.clear();
    for (const port of views) {
      try {
        port.postMessage({ event: "session-invalidated" });
      } catch {
        views.delete(port);
      }
    }
  };
  browser.runtime.onConnect.addListener((port) => {
    if (
      port.name !== "aeglo-view" ||
      !isTrustedView(
        port.sender ?? {},
        browser.runtime.id,
        browser.runtime.getURL("/"),
      )
    ) {
      port.disconnect();
      return;
    }
    views.add(port);
    port.onDisconnect.addListener(() => views.delete(port));
  });
  let queue: Promise<unknown> = Promise.resolve();
  const usernames = new Map<
    number,
    { origin: string; username: string; expires: number }
  >();
  let pending: {
    origin: string;
    username: string;
    password: string;
    expires: number;
    tabId: number;
  } | null = null;
  const clearPending = () => {
    pending = null;
    void browser.action.setBadgeText({ text: "" });
  };
  const lock = () => {
    service.lock();
    usernames.clear();
    clearPending();
    invalidate();
  };
  browser.alarms.create("session-check", { periodInMinutes: 0.5 });
  browser.alarms.onAlarm.addListener(() => {
    try {
      service.getSession();
      queue = queue.then(async () => {
        try {
          await service.maintenance();
        } catch {
          /* Locked sessions are cleaned on next unlock; storage errors never trigger repair. */
        }
      });
      if (pending && pending.expires <= Date.now()) clearPending();
      for (const [id, value] of usernames)
        if (value.expires <= Date.now()) usernames.delete(id);
    } catch {
      lock();
    }
  });
  browser.idle.setDetectionInterval(60);
  browser.idle.onStateChanged.addListener((state) => {
    try {
      if (
        state !== "active" &&
        service.getSession().data.preferences.lockOnIdle
      )
        lock();
    } catch {
      /* already locked */
    }
  });
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus
      .removeAll()
      .then(() =>
        browser.contextMenus.create({
          id: "aeglo-fill",
          title: "Choose an account in Aeglo",
          contexts: ["editable"],
          documentUrlPatterns: ["https://*/*"],
        }),
      )
      .catch(() => undefined);
  });
  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "aeglo-fill" && tab?.url?.startsWith("https:"))
      void browser.action
        .openPopup({ windowId: tab.windowId })
        .catch(() => undefined);
  });
  browser.commands.onCommand.addListener((command) => {
    if (command === "open-vault")
      void browser.tabs.create({ url: browser.runtime.getURL("/vault.html") });
  });
  browser.permissions.onRemoved.addListener((permissions) => {
    if (permissions.origins?.length) {
      clearPending();
      usernames.clear();
    }
  });
  browser.tabs.onRemoved.addListener((id) => {
    usernames.delete(id);
    if (pending?.tabId === id) clearPending();
  });
  browser.tabs.onUpdated.addListener((id, changes) => {
    const candidate = usernames.get(id);
    if (
      candidate &&
      changes.url &&
      !matchesOrigin(candidate.origin, changes.url)
    )
      usernames.delete(id);
    if (
      pending?.tabId === id &&
      changes.url &&
      !matchesOrigin(pending.origin, changes.url)
    )
      clearPending();
  });
  const captureSchema = z
    .object({
      action: z.enum(["capture", "capture-username"]),
      username: z.string().max(10000),
      password: z.string().max(10000).default(""),
    })
    .strict();
  browser.runtime.onMessage.addListener(
    (raw: unknown, sender): Promise<Response> => {
      const task = queue.then(async (): Promise<Response> => {
        try {
          if (
            !isTrustedView(
              sender,
              browser.runtime.id,
              browser.runtime.getURL("/"),
            )
          ) {
            if (
              z
                .object({ action: z.literal("open-popup") })
                .strict()
                .safeParse(raw).success
            ) {
              if (
                sender.id !== browser.runtime.id ||
                sender.frameId !== 0 ||
                sender.tab?.id === undefined ||
                !sender.url?.startsWith("https:")
              )
                throw new VaultError("Unauthorized request.");
              const tab = await browser.tabs.get(sender.tab.id);
              if (!tab.active || !matchesOrigin(sender.url, tab.url ?? ""))
                throw new VaultError("Website changed.");
              await browser.action.openPopup({ windowId: tab.windowId });
              return { ok: true, value: null };
            }
            const inlineResult = await inline.handle(raw, sender);
            if (inlineResult) return inlineResult;
            const captured = captureSchema.safeParse(raw);
            if (
              !captured.success ||
              sender.id !== browser.runtime.id ||
              sender.frameId !== 0 ||
              sender.tab?.id === undefined ||
              !sender.url?.startsWith("https:")
            )
              throw new VaultError("Unauthorized request.");
            const s = service.getSession(),
              tab = await browser.tabs.get(sender.tab.id);
            if (service.getSession() !== s)
              throw new VaultError("Session changed.");
            if (
              !s.data.preferences.autosave ||
              !matchesOrigin(sender.url, tab.url ?? "")
            )
              throw new VaultError("Capture unavailable.");
            const origin = new URL(sender.url).origin;
            if (
              !(await browser.permissions.contains({
                origins: [origin + "/*"],
              }))
            )
              throw new VaultError("Website permission was revoked.");
            if (service.getSession() !== s)
              throw new VaultError("Session changed.");
            if (s.data.preferences.ignoredOrigins.includes(origin))
              throw new VaultError("Site ignored.");
            if (captured.data.action === "capture-username") {
              if (captured.data.username) {
                if (usernames.size >= 32)
                  usernames.delete(usernames.keys().next().value!);
                usernames.set(sender.tab.id, {
                  origin,
                  username: captured.data.username,
                  expires: Date.now() + 120000,
                });
              }
              return { ok: true, value: null };
            }
            if (!captured.data.password)
              throw new VaultError("No submitted password.");
            const candidate = usernames.get(sender.tab.id);
            if (
              !captured.data.username &&
              candidate &&
              candidate.origin === origin &&
              candidate.expires > Date.now()
            )
              captured.data.username = candidate.username;
            usernames.delete(sender.tab.id);
            const same = s.data.items.some(
              (i) =>
                i.status === "active" &&
                i.username === captured.data.username &&
                i.password === captured.data.password &&
                i.urls.some((u) => matchesOrigin(u, origin)),
            );
            if (!same) {
              pending = {
                ...captured.data,
                origin,
                tabId: sender.tab.id,
                expires: Date.now() + 120000,
              };
              await browser.action.setBadgeText({ text: "+" });
              await browser.action.setBadgeBackgroundColor({
                color: "#C88A00",
              });
            }
            return { ok: true, value: null };
          }
          const transport = z
            .object({
              request: requestSchema,
              sessionToken: z.uuid().optional(),
            })
            .strict()
            .parse(raw);
          const req = transport.request;
          const publicActions = [
            "state",
            "status",
            "create",
            "unlock",
            "lock",
            "preview-backup",
          ];
          if (
            !publicActions.includes(req.action) &&
            !(req.action === "restore" && req.mode === "new")
          ) {
            if (transport.sessionToken !== service.getSession().token)
              throw new VaultError(
                "Session changed. Unlock or refresh the vault before retrying.",
              );
          }
          let value: unknown = null;
          switch (req.action) {
            case "status":
              value = service.status();
              break;
            case "state":
              value = await service.snapshot();
              break;
            case "touch":
              service.touch();
              break;
            case "lock":
              lock();
              break;
            case "create":
              clearPending();
              await service.create(req.name, req.password);
              invalidate();
              break;
            case "unlock":
              clearPending();
              await service.unlock(req.id, req.password);
              await service.recordActivity("vault-unlocked");
              invalidate();
              break;
            case "restore-version":
              await service.restoreVersion(req.id, req.versionId, req.password);
              break;
            case "save-template":
              await service.saveTemplate(req.template);
              break;
            case "delete-template":
              await service.deleteTemplate(req.id);
              break;
            case "save":
              await service.saveItem(req.item);
              break;
            case "bulk":
              await service.bulk(req.ids, req.operation, req.password);
              break;
            case "preferences":
              await service.preferences(req.preferences);
              if (!req.preferences.autosave) {
                clearPending();
                usernames.clear();
              } else {
                if (
                  pending &&
                  req.preferences.ignoredOrigins.includes(pending.origin)
                )
                  clearPending();
                for (const [id, candidate] of usernames)
                  if (req.preferences.ignoredOrigins.includes(candidate.origin))
                    usernames.delete(id);
              }
              break;
            case "rename":
              await service.rename(req.name);
              break;
            case "change-password":
              await service.changePassword(req.current, req.replacement);
              clearPending();
              invalidate();
              break;
            case "backup":
              value = await service.backup(req.password);
              break;
            case "preview-backup":
              value = await service.previewBackup(req.raw, req.password);
              break;
            case "restore":
              await service.restore(
                req.raw,
                req.password,
                req.mode,
                req.currentPassword,
              );
              clearPending();
              break;
            case "import":
              value = await service.importItems(req.items, req.conflict);
              break;
            case "export": {
              await service.verify(req.password);
              await service.recordActivity("export-requested");
              const items = service
                .getSession()
                .data.items.filter((i) => !req.ids || req.ids.includes(i.id));
              value =
                req.format === "json"
                  ? JSON.stringify(items, null, 2)
                  : exportCsv(items);
              break;
            }
            case "delete-vault":
              await service.deleteVault(req.password);
              clearPending();
              break;
            case "move":
              await service.move(req.ids, req.targetId, req.password);
              break;
            case "integrity-check":
              value = await service.integrityCheck();
              break;
            case "verify-developer": {
              const item = service
                .getSession()
                .data.items.find(
                  (i) => i.id === req.id && i.type === "developer",
                );
              if (!item) throw new VaultError("Developer item not found.");
              await service.verify(req.password);
              await service.recordActivity("verification-succeeded");
              break;
            }
            case "verify-totp-export": {
              service.getSession();
              await service.verify(req.password);
              await service.recordActivity("verification-succeeded");
              break;
            }
            case "capture-tab-qr": {
              service.getSession();
              const [tab] = await browser.tabs.query({
                active: true,
                lastFocusedWindow: true,
              });
              if (!tab?.id || tab.windowId === undefined) {
                throw new VaultError(
                  "Open a webpage with a visible QR code and retry.",
                );
              }
              if (tab.url && !tab.url.startsWith("http")) {
                throw new VaultError(
                  "Switch to a webpage tab with a visible QR code, or open Aeglo from the toolbar popup on that page.",
                );
              }
              try {
                value = await browser.tabs.captureVisibleTab(tab.windowId, {
                  format: "png",
                });
              } catch {
                throw new VaultError(
                  "Could not capture this tab. Open Aeglo from the toolbar popup on the webpage, or enable Aeglo on this site first.",
                );
              }
              break;
            }
            case "current-tab": {
              service.getSession();
              const [tab] = await browser.tabs.query({
                active: true,
                currentWindow: true,
              });
              value =
                tab?.id !== undefined && tab.url?.startsWith("https:")
                  ? { id: tab.id, origin: new URL(tab.url).origin }
                  : null;
              break;
            }
            case "enable-site": {
              service.getSession();
              const origin = new URL(req.origin).origin;
              if (
                !origin.startsWith("https:") ||
                !(await browser.permissions.contains({
                  origins: [origin + "/*"],
                }))
              )
                throw new VaultError("Website permission is required.");
              const scripts =
                await browser.scripting.getRegisteredContentScripts();
              const scriptId =
                "site-" +
                Array.from(new TextEncoder().encode(origin), (b) =>
                  b.toString(16).padStart(2, "0"),
                ).join("");
              if (!scripts.some((s) => s.id === scriptId))
                await browser.scripting.registerContentScripts([
                  {
                    id: scriptId,
                    matches: [origin + "/*"],
                    js: ["/content-scripts/capture.js"],
                    runAt: "document_idle",
                    allFrames: false,
                    persistAcrossSessions: true,
                  },
                ]);
              const [tab] = await browser.tabs.query({
                active: true,
                currentWindow: true,
              });
              if (tab?.id !== undefined && matchesOrigin(origin, tab.url ?? ""))
                await browser.scripting.executeScript({
                  target: { tabId: tab.id, frameIds: [0] },
                  files: ["/content-scripts/capture.js"],
                });
              break;
            }
            case "fill-generated": {
              const s = service.getSession(),
                tab = await browser.tabs.get(req.tabId);
              if (
                service.getSession() !== s ||
                !s.data.preferences.autofill ||
                !tab.active ||
                !tab.url ||
                !matchesOrigin(req.origin, tab.url)
              )
                throw new VaultError("Website or session changed.");
              const count = await executeGuardedFill(
                req.tabId,
                req.origin,
                { mode: "generated", password: req.password },
                () => {
                  if (service.getSession() !== s)
                    throw new VaultError("Session changed.");
                },
              );
              if (!count)
                throw new VaultError("No visible new-password field found.");
              break;
            }
            case "preview-mapping": {
              const session = service.getSession();
              const count = await executeGuardedFill(
                req.tabId,
                req.mapping.origin,
                { mode: "preview", mapping: req.mapping },
                () => {
                  if (service.getSession() !== session)
                    throw new VaultError("Session changed.");
                },
              );
              if (!count)
                throw new VaultError("No mapped inputs could be highlighted.");
              value = { count };
              break;
            }
            case "fill": {
              const s = service.getSession(),
                item = s.data.items.find(
                  (i) => i.id === req.id && i.status === "active",
                );
              const tab = await browser.tabs.get(req.tabId);
              if (
                service.getSession() !== s ||
                !s.data.preferences.autofill ||
                !item ||
                !tab.active ||
                !tab.url ||
                !matchesOrigin(req.origin, tab.url)
              )
                throw new VaultError("Website or session changed.");
              let payload: FillPayload;
              if (req.kind === "personal") {
                if (
                  !req.confirmed ||
                  !["card", "identity", "custom"].includes(item.type)
                )
                  throw new VaultError(
                    "Confirm sharing this item with the website first.",
                  );
                if (
                  item.type === "custom" &&
                  !item.urls.some((url) => matchesOrigin(url, req.origin))
                )
                  throw new VaultError(
                    "Custom autofill requires an exact saved HTTPS website.",
                  );
                payload = {
                  mode: "fields",
                  customFields: customFillFields(item, req.origin),
                };
              } else {
                if (
                  item.type !== "login" ||
                  !item.urls.some((url) => matchesOrigin(url, tab.url!))
                )
                  throw new VaultError(
                    "Autofill requires an exact saved HTTPS origin.",
                  );
                payload =
                  req.kind === "otp"
                    ? { mode: "otp", otp: (await totp(item.totp)).code }
                    : {
                        mode: "login",
                        mapping: item.autofillMappings?.find(
                          (mapping) => mapping.origin === req.origin,
                        ),
                        customFields: customFillFields(item, req.origin),
                        disabledLoginFields: item.disabledLoginFields,
                        username: item.username,
                        password: item.password,
                      };
              }
              if (service.getSession() !== s)
                throw new VaultError("Session changed.");
              const count = await executeGuardedFill(
                req.tabId,
                req.origin,
                payload,
                () => {
                  if (service.getSession() !== s)
                    throw new VaultError("Session changed.");
                },
              );
              if (!count)
                throw new VaultError(
                  "No unambiguous visible fields found. Open the correct form and retry.",
                );
              // A dispatched injection cannot be recalled if the browser locks mid-flight.
              if (service.getSession() === s)
                await service.saveItem(
                  { ...item, lastUsedAt: Date.now() },
                  "autofill-completed",
                );
              break;
            }
            case "pending": {
              service.getSession();
              if (pending && pending.expires <= Date.now()) clearPending();
              value = pending
                ? {
                    origin: pending.origin,
                    username: pending.username,
                    matches: service
                      .getSession()
                      .data.items.filter(
                        (i) =>
                          i.type === "login" &&
                          i.status === "active" &&
                          i.username === pending!.username &&
                          i.urls.some((u) => matchesOrigin(u, pending!.origin)),
                      )
                      .map((i) => ({ id: i.id, title: i.title })),
                  }
                : null;
              break;
            }
            case "dismiss-capture": {
              if (pending && req.ignore) {
                const s = service.getSession();
                await service.preferences({
                  ...s.data.preferences,
                  ignoredOrigins: [
                    ...new Set([
                      ...s.data.preferences.ignoredOrigins,
                      pending.origin,
                    ]),
                  ],
                });
              }
              clearPending();
              break;
            }
            case "save-capture": {
              service.getSession();
              if (!pending || pending.expires <= Date.now()) {
                clearPending();
                throw new VaultError(
                  "Captured login expired. Submit the form again.",
                );
              }
              const previous = req.updateId
                ? service
                    .getSession()
                    .data.items.find(
                      (i) =>
                        i.id === req.updateId &&
                        i.username === pending!.username &&
                        i.urls.some((u) => matchesOrigin(u, pending!.origin)),
                    )
                : undefined;
              if (req.updateId && !previous)
                throw new VaultError("Login no longer matches.");
              await service.saveItem(
                itemSchema.parse({
                  ...previous,
                  id: previous?.id ?? crypto.randomUUID(),
                  type: "login",
                  title: req.title,
                  username: pending.username,
                  password: pending.password,
                  urls: previous?.urls ?? [pending.origin],
                  createdAt: previous?.createdAt ?? Date.now(),
                  updatedAt: Date.now(),
                }),
              );
              clearPending();
              break;
            }
          }
          invalidate();
          return { ok: true, value };
        } catch (error) {
          invalidate();
          if (error instanceof VaultError)
            return { ok: false, error: error.message };
          return {
            ok: false,
            error:
              "Operation failed. Check your input, password, storage space, and vault integrity; then retry.",
          };
        }
      });
      queue = task.then(
        () => undefined,
        () => undefined,
      );
      return task;
    },
  );
});
