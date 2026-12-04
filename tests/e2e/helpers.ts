import {
  chromium,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { mkdtemp, cp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { Request, Response } from "../../core/messages";
import type { Snapshot } from "../../core/vault-service";
export const master = "synthetic-flow-master-42!";
export async function launchExtension(grantFixtures = true, locale?: string) {
  const profile = await mkdtemp(join(tmpdir(), "aeglo-flows-")),
    extension = join(profile, "extension");
  await cp(resolve(".output/chrome-mv3"), extension, { recursive: true });
  const manifest = JSON.parse(
    await readFile(join(extension, "manifest.json"), "utf8"),
  );
  manifest.host_permissions = grantFixtures
    ? ["https://login.aeglo.test/*", "https://evil.aeglo.test/*"]
    : [];
  await writeFile(join(extension, "manifest.json"), JSON.stringify(manifest));
  let context: BrowserContext | undefined;
  let extensionId: string | undefined;
  try {
    const channel = process.env.AEGLO_BROWSER_CHANNEL ?? "chromium";
    if (!["chromium", "chrome", "msedge"].includes(channel))
      throw new Error("Unsupported test browser channel");
    context = await chromium.launchPersistentContext(profile, {
      channel,
      locale,
      headless: true,
      ignoreDefaultArgs: ["--disable-extensions"],
      args:
        channel === "chromium"
          ? [
              `--disable-extensions-except=${extension}`,
              `--load-extension=${extension}`,
            ]
          : ["--enable-unsafe-extension-debugging"],
    });
    if (channel !== "chromium") {
      const browser = context.browser();
      if (!browser) throw new Error("Browser CDP session unavailable");
      const cdp = await browser.newBrowserCDPSession();
      try {
        extensionId = (
          await cdp.send("Extensions.loadUnpacked", { path: extension })
        ).id;
      } finally {
        await cdp.detach();
      }
    }
  } catch (error) {
    await context?.close();
    await rm(profile, { recursive: true, force: true });
    throw error;
  }
  if (!context) throw new Error("Test browser did not launch");
  let root: string;
  if (extensionId) root = `chrome-extension://${extensionId}`;
  else {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    const url = new URL(worker.url());
    root = `${url.protocol}//${url.host}`;
  }
  let activeContext = context;
  const page = await context.newPage();
  await page.goto(root + "/vault.html");
  return {
    context,
    page,
    root,
    extension,
    profile,
    restart: async () => {
      await activeContext.close();
      const channel = process.env.AEGLO_BROWSER_CHANNEL ?? "chromium";
      activeContext = await chromium.launchPersistentContext(profile, {
        channel,
        locale,
        headless: true,
        ignoreDefaultArgs: ["--disable-extensions"],
        args:
          channel === "chromium"
            ? [
                `--disable-extensions-except=${extension}`,
                `--load-extension=${extension}`,
              ]
            : ["--enable-unsafe-extension-debugging"],
      });
      if (channel !== "chromium") {
        const browser = activeContext.browser();
        if (!browser) throw new Error("Browser CDP session unavailable");
        const cdp = await browser.newBrowserCDPSession();
        try {
          const loaded = await cdp.send("Extensions.loadUnpacked", {
            path: extension,
          });
          if (`chrome-extension://${loaded.id}` !== root)
            throw new Error("Extension identity changed across restart");
        } finally {
          await cdp.detach();
        }
      }
      const reopened = await activeContext.newPage();
      await reopened.goto(root + "/vault.html");
      return { page: reopened, context: activeContext };
    },
    browserVersion: context.browser()?.version() ?? "unknown",
    close: async () => {
      await activeContext.close();
      await rm(profile, { recursive: true, force: true });
    },
  };
}
export async function createVault(
  page: Page,
  name = "Flow vault",
  password = master,
) {
  await expect(
    page.getByRole("button", { name: /^Create (your )?vault$/ }),
  ).toBeVisible();
  if (
    await page
      .getByRole("button", { name: "Create your vault", exact: true })
      .isVisible()
  )
    await page
      .getByRole("button", { name: "Create your vault", exact: true })
      .click();
  await page.getByLabel("Vault name", { exact: true }).fill(name);
  await page.getByLabel("Master password", { exact: true }).fill(password);
  await page
    .getByLabel("Confirm master password", { exact: true })
    .fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create vault", exact: true }).click();
  await expect(page.getByText("Vault unlocked", { exact: true })).toBeVisible();
  // Functional UI tests must not depend on the host OS idle transition.
  // Production defaults are unchanged; native OS-idle behavior is a manual gate.
  const state = await snapshot(page);
  const result = await rpc(page, {
    action: "preferences",
    preferences: { ...state.data!.preferences, lockOnIdle: false },
  });
  if (!result.ok) throw new Error(result.error);
}
export async function rpc<T>(
  page: Page,
  request: Request,
): Promise<Response<T>> {
  return page.evaluate(async (request) => {
    const api = (
      globalThis as unknown as {
        chrome: {
          runtime: { sendMessage: (message: unknown) => Promise<Response> };
        };
      }
    ).chrome;
    const state = await api.runtime.sendMessage({
      request: { action: "state" },
    });
    if (!state.ok) throw new Error("Could not read test state");
    return api.runtime.sendMessage({
      request,
      sessionToken: (state.value as Snapshot).sessionToken ?? undefined,
    });
  }, request) as Promise<Response<T>>;
}
export async function snapshot(page: Page): Promise<Snapshot> {
  const result = await rpc<Snapshot>(page, { action: "state" });
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
export async function unlock(page: Page, password = master) {
  await expect(
    page.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Master password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Unlock vault", exact: true }).click();
  await expect(page.getByText("Vault unlocked", { exact: true })).toBeVisible();
}
export async function openSettings(page: Page) {
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Settings", exact: true }),
  ).toBeVisible();
}
export async function backupViaUi(page: Page) {
  await openSettings(page);
  await page
    .getByRole("button", { name: "Encrypted backup", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Confirm master password").fill(master);
  const downloadPromise = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download", exact: true }).click();
  const download = await downloadPromise,
    path = await download.path();
  if (!path) throw new Error("Backup file not created");
  const raw = await readFile(path, "utf8");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  return raw;
}

export async function chooseSelect(
  control: import("@playwright/test").Locator,
  value: string | { label: string },
) {
  await control.click();
  const page = control.page();
  if (typeof value === "string")
    await page
      .locator(`[role="option"][data-value=${JSON.stringify(value)}]`)
      .click();
  else
    await page.getByRole("option", { name: value.label, exact: true }).click();
}
