import { chooseSelect } from "./helpers";
import QRCode from "qrcode";
import {
  test,
  expect,
  chromium,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { launchExtension } from "./helpers";
test.describe.configure({ mode: "serial" });
let context: BrowserContext,
  page: Page,
  root: string,
  app: Awaited<ReturnType<typeof launchExtension>> | undefined;
const master = "synthetic-e2e-master-42!";
test.beforeAll(async () => {
  if (process.env.AEGLO_CDP_URL) {
    const browser = await chromium.connectOverCDP(process.env.AEGLO_CDP_URL);
    context = browser.contexts()[0]!;
  } else {
    app = await launchExtension();
    context = app.context;
    page = app.page;
    root = app.root;
    return;
  }
  let worker = context.serviceWorkers()[0];
  worker ??= await context.waitForEvent("serviceworker");
  root = new URL(worker.url()).origin;
  // chrome-extension origin is opaque to Node URL; retain protocol and host explicitly.
  const workerUrl = new URL(worker.url());
  root = `${workerUrl.protocol}//${workerUrl.host}`;
  page = await context.newPage();
  await page.goto(root + "/vault.html");
});
test.afterAll(async () => {
  await page?.close();
  if (!process.env.AEGLO_CDP_URL) {
    await app?.close();
  }
});
test("onboarding, encrypted CRUD, search, trash, generator, settings, export and relock", async () => {
  await expect(
    page.getByRole("heading", { name: "Privacy is golden." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create your vault", exact: true })
    .click();
  await page.getByLabel("Vault name").fill("E2E vault");
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page
    .getByLabel("Confirm master password", { exact: true })
    .fill(master);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create vault", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little peace of mind." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "New item", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Synthetic login");
  await page.getByLabel("Username or email").fill("test@example.invalid");
  await page
    .getByLabel("Password", { exact: true })
    .fill("synthetic-unique-password-42!");
  await page
    .getByPlaceholder("https://example.com")
    .fill("https://example.invalid/login");
  const qrSecret =
    "otpauth://totp/Synthetic?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&digits=8";
  await page
    .getByRole("button", { name: /^Two-factor authentication/ })
    .click();
  await page.getByLabel("Import TOTP QR image", { exact: true }).setInputFiles({
    name: "synthetic-totp.png",
    mimeType: "image/png",
    buffer: await QRCode.toBuffer(qrSecret),
  });
  await expect(
    page.getByLabel("Authenticator secret or otpauth URI", { exact: true }),
  ).toHaveValue(qrSecret);
  await page.getByRole("button", { name: "Save item", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Synthetic login", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("synthetic-unique-password-42!", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Search vault", exact: true })
    .fill("no-match");
  await expect(
    page.getByRole("heading", { name: "No matching secrets" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search vault", exact: true })
    .fill("Synthetic");
  await page.getByLabel("Toggle favorite").click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Updated synthetic login");
  await page.getByRole("button", { name: "Save item", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Updated synthetic login" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Move to trash", exact: true })
    .click();
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  await page
    .locator(".item-select")
    .filter({ hasText: "Updated synthetic login" })
    .click();
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await page.getByRole("button", { name: "Generator", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Password generator" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "Passphrase", exact: true }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await page
    .getByRole("button", { name: "Encrypted backup", exact: true })
    .click();
  await page.getByLabel("Confirm master password").fill(master);
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.aeglo$/);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByLabel("Lock vault", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A little peace of mind." }),
  ).toBeVisible();
  const persisted = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("aeglo");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      const r = db.transaction("vaults").objectStore("vaults").getAll();
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    db.close();
    return JSON.stringify(rows);
  });
  expect(persisted).not.toContain("synthetic-unique-password-42!");
  expect(persisted).not.toContain("test@example.invalid");
  expect(persisted).not.toContain("Updated synthetic login");
  await page.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 400, height: 600 });
  await popup.goto(root + "/popup.html");
  await expect(
    popup.getByText("Vault unlocked", { exact: true }),
  ).toBeVisible();
  await popup.screenshot({ path: "test-results/popup.png" });
  await popup.close();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Generator", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Password generator" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Vault", exact: true }).click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/mobile-vault.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 720 });
});

// Test-only narrow fixture host grants avoid a browser toolbar prompt in headless mode.
// The production manifest remains unchanged and is checked separately.
test("explicit exact-origin autofill and locked/foreign-origin denial", async () => {
  await context.route("https://login.aeglo.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Local synthetic login</title><form><label>Email<input name="email" autocomplete="username" type="email"></label><label>Password<input name="password" autocomplete="current-password" type="password"></label><button type="submit">Sign in</button></form>',
    }),
  );
  const item = {
    id: crypto.randomUUID(),
    type: "login",
    title: "Autofill fixture",
    username: "synthetic@aeglo.test",
    password: "synthetic-form-secret-42!",
    urls: ["https://login.aeglo.test"],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const send = async (message: Record<string, unknown>) =>
    page.evaluate(async (message) => {
      const api = (
        globalThis as unknown as {
          chrome: {
            runtime: {
              sendMessage: (
                message: unknown,
              ) => Promise<{ ok: boolean; value: unknown; error?: string }>;
            };
          };
        }
      ).chrome;
      const state = await api.runtime.sendMessage({
        request: { action: "state" },
      });
      const sessionToken = (state.value as { sessionToken: string | null })
        .sessionToken;
      return api.runtime.sendMessage({
        request: message,
        sessionToken: sessionToken ?? undefined,
      });
    }, message);
  expect((await send({ action: "save", item })).ok).toBe(true);
  const site = await context.newPage();
  await site.goto("https://login.aeglo.test/signin");
  await site.bringToFront();
  const tab = (await send({ action: "current-tab" })).value as {
    id: number;
    origin: string;
  };
  expect(tab.origin).toBe("https://login.aeglo.test");
  expect(
    (
      await send({
        action: "fill",
        id: item.id,
        tabId: tab.id,
        origin: "https://evil.aeglo.test",
      })
    ).ok,
  ).toBe(false);
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue("");
  expect(
    (
      await send({
        action: "fill",
        id: item.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("Email", { exact: true })).toHaveValue(
    item.username,
  );
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
    item.password,
  );
  await site.getByLabel("Password", { exact: true }).fill("");
  expect((await send({ action: "lock" })).ok).toBe(true);
  expect(
    (
      await send({
        action: "fill",
        id: item.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(false);
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue("");
  await site.close();
  await page.bringToFront();
  await page.reload();
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault", exact: true }).click();
});
test("autosave captures only a submission and requires trusted user confirmation", async () => {
  const site = await context.newPage();
  await site.goto("https://login.aeglo.test/signup");
  await site.bringToFront();
  const response = await page.evaluate(async () => {
    const api = (
      globalThis as unknown as {
        chrome: {
          runtime: {
            sendMessage: (
              message: unknown,
            ) => Promise<{ ok: boolean; value: unknown }>;
          };
        };
      }
    ).chrome;
    const state = await api.runtime.sendMessage({
      request: { action: "state" },
    });
    return api.runtime.sendMessage({
      request: { action: "enable-site", origin: "https://login.aeglo.test" },
      sessionToken: (state.value as { sessionToken: string }).sessionToken,
    });
  });
  expect(response.ok).toBe(true);
  await site.getByLabel("Email", { exact: true }).fill("new-user@aeglo.test");
  await site
    .getByLabel("Password", { exact: true })
    .fill("new-synthetic-secret-42!");
  await site.evaluate(() =>
    document
      .querySelector("form")!
      .addEventListener("submit", (e) => e.preventDefault()),
  );
  await site.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.bringToFront();
  await page.reload();
  await expect(
    page.getByText("Save this submitted login?", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Captured login title").fill("Captured test login");
  await page.getByRole("button", { name: "Save login", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search vault", exact: true })
    .fill("Captured test login");
  await expect(
    page.locator(".item-select").filter({ hasText: "Captured test login" }),
  ).toBeVisible();
});

test("multistep submissions retain the username temporarily and password updates require approval", async () => {
  await context.route("https://login.aeglo.test/multistep", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Multi-step fixture</title><form id="first"><label>Step email<input name="email" type="email" autocomplete="username"></label><button>Next step</button></form><form id="second"><label>Step password<input type="password" autocomplete="current-password"></label><button>Complete sign in</button></form>',
    }),
  );
  const site = await context.newPage();
  await site.goto("https://login.aeglo.test/multistep");
  await site.bringToFront();
  await site.evaluate(() =>
    document
      .querySelectorAll("form")
      .forEach((f) => f.addEventListener("submit", (e) => e.preventDefault())),
  );
  await site
    .getByLabel("Step email", { exact: true })
    .fill("multistep@aeglo.test");
  await site.getByRole("button", { name: "Next step", exact: true }).click();
  await site
    .getByLabel("Step password", { exact: true })
    .fill("synthetic-multistep-secret-42!");
  await site
    .getByRole("button", { name: "Complete sign in", exact: true })
    .click();
  await page.bringToFront();
  await page.reload();
  await expect(
    page.getByText(/https:\/\/login.aeglo.test · multistep@aeglo.test/),
  ).toBeVisible();
  await page.getByLabel("Captured login title").fill("Multistep fixture");
  await page.getByRole("button", { name: "Save login", exact: true }).click();
  await site.bringToFront();
  await site
    .getByLabel("Step email", { exact: true })
    .fill("multistep@aeglo.test");
  await site.getByRole("button", { name: "Next step", exact: true }).click();
  await site
    .getByLabel("Step password", { exact: true })
    .fill("synthetic-updated-secret-42!");
  await site
    .getByRole("button", { name: "Complete sign in", exact: true })
    .click();
  await page.bringToFront();
  await page.reload();
  await expect(
    page.getByText("Save this submitted login?", { exact: true }),
  ).toBeVisible();
  await chooseSelect(page.getByLabel("Save or update login"), {
    label: "Update Multistep fixture",
  });
  await page
    .getByRole("button", { name: "Update password", exact: true })
    .click();
  const items = await page.evaluate(async () => {
    const api = (
      globalThis as unknown as {
        chrome: {
          runtime: {
            sendMessage: (message: unknown) => Promise<{
              value: {
                data: {
                  items: {
                    title: string;
                    username: string;
                    password: string;
                  }[];
                };
              };
            }>;
          };
        };
      }
    ).chrome;
    return (
      await api.runtime.sendMessage({ request: { action: "state" } })
    ).value.data.items.filter((i) => i.username === "multistep@aeglo.test");
  });
  expect(items).toHaveLength(1);
  expect(items[0]?.password).toBe("synthetic-updated-secret-42!");
  await site.close();
});

test("personal autofill needs confirmation, and OTP/new-password fill use explicit fields", async () => {
  await context.route("https://login.aeglo.test/tools", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Synthetic checkout</title><form><label>Cardholder<input autocomplete="cc-name"></label><label>Card number<input autocomplete="cc-number"></label><label>Full name<input autocomplete="name"></label><label>Identity email<input autocomplete="email" type="email"></label><label>Authenticator<input autocomplete="one-time-code"></label><label>New password<input autocomplete="new-password" type="password"></label><label>Confirm password<input autocomplete="new-password" type="password"></label></form>',
    }),
  );
  const send = async (message: Record<string, unknown>) =>
    page.evaluate(async (message) => {
      const api = (
        globalThis as unknown as {
          chrome: {
            runtime: {
              sendMessage: (
                message: unknown,
              ) => Promise<{ ok: boolean; value: unknown }>;
            };
          };
        }
      ).chrome;
      const state = await api.runtime.sendMessage({
        request: { action: "state" },
      });
      return api.runtime.sendMessage({
        request: message,
        sessionToken: (state.value as { sessionToken: string }).sessionToken,
      });
    }, message);
  const card = {
    id: crypto.randomUUID(),
    type: "card",
    title: "Synthetic card",
    fields: [
      { name: "Cardholder", kind: "text", value: "Synthetic User" },
      { name: "Card number", kind: "secret", value: "4111111111111111" },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const identity = {
    id: crypto.randomUUID(),
    type: "identity",
    title: "Synthetic identity",
    fields: [
      { name: "Full name", kind: "text", value: "Synthetic User" },
      { name: "Email", kind: "text", value: "identity@aeglo.test" },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const otp = {
    id: crypto.randomUUID(),
    type: "login",
    title: "Synthetic OTP",
    urls: ["https://login.aeglo.test"],
    totp: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  for (const item of [card, identity, otp])
    expect((await send({ action: "save", item })).ok).toBe(true);
  const site = await context.newPage();
  await site.goto("https://login.aeglo.test/tools");
  await site.bringToFront();
  const tab = (await send({ action: "current-tab" })).value as {
    id: number;
    origin: string;
  };
  expect(
    (
      await send({
        action: "fill",
        kind: "personal",
        id: card.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(false);
  await expect(site.getByLabel("Card number", { exact: true })).toHaveValue("");
  expect(
    (
      await send({
        action: "fill",
        kind: "personal",
        confirmed: true,
        id: card.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("Card number", { exact: true })).toHaveValue(
    "4111111111111111",
  );
  expect(
    (
      await send({
        action: "fill",
        kind: "personal",
        confirmed: true,
        id: identity.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("Identity email", { exact: true })).toHaveValue(
    "identity@aeglo.test",
  );
  expect(
    (
      await send({
        action: "fill",
        kind: "otp",
        id: otp.id,
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("Authenticator", { exact: true })).toHaveValue(
    /^\d{6}$/,
  );
  expect(
    (
      await send({
        action: "fill-generated",
        password: "synthetic-new-secret-42!",
        tabId: tab.id,
        origin: tab.origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("New password", { exact: true })).toHaveValue(
    "synthetic-new-secret-42!",
  );
  await expect(
    site.getByLabel("Confirm password", { exact: true }),
  ).toHaveValue("synthetic-new-secret-42!");
  await site.close();
  await page.bringToFront();
});

test("stale UI session tokens are rejected and lock propagates across views", async () => {
  const old = await page.evaluate(async () => {
    const api = (
      globalThis as unknown as {
        chrome: {
          runtime: {
            sendMessage: (
              message: unknown,
            ) => Promise<{ ok: boolean; value: { sessionToken: string } }>;
          };
        };
      }
    ).chrome;
    return (await api.runtime.sendMessage({ request: { action: "state" } }))
      .value.sessionToken;
  });
  const other = await context.newPage();
  await other.goto(root + "/popup.html");
  await expect(
    other.getByText("Vault unlocked", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Lock vault", exact: true }).click();
  await expect(
    other.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault", exact: true }).click();
  await expect(page.getByText("Vault unlocked", { exact: true })).toBeVisible();
  const denied = await page.evaluate(async (token) => {
    const api = (
      globalThis as unknown as {
        chrome: {
          runtime: {
            sendMessage: (
              message: unknown,
            ) => Promise<{ ok: boolean; error: string }>;
          };
        };
      }
    ).chrome;
    return api.runtime.sendMessage({
      request: { action: "rename", name: "Must not change" },
      sessionToken: token,
    });
  }, old);
  expect(denied.ok).toBe(false);
  expect(denied.error).toContain("Session changed");
  await other.close();
});

test("background worker restart loses the in-memory session and fails closed", async () => {
  const cdp = await context.newCDPSession(page);
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.stopAllWorkers");
  await cdp.detach();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
});
