import { test, expect, type Page } from "@playwright/test";
import { launchExtension, createVault, rpc, snapshot } from "./helpers";
import { itemSchema } from "../../core/schema";
let app: Awaited<ReturnType<typeof launchExtension>>, site: Page;
const origin = "https://login.aeglo.test";
async function save(
  title: string,
  url: string,
  status: "active" | "trash" = "active",
) {
  const item = itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title,
    username: "private-username@aeglo.test",
    password: "synthetic-priority-password-42!",
    urls: [url],
    status,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  expect((await rpc(app.page, { action: "save", item })).ok).toBe(true);
  return item;
}
async function openPopup() {
  await site.bringToFront();
  await app.page.setViewportSize({ width: 400, height: 600 });
  await app.page.goto(app.root + "/popup.html");
  await expect(app.page.locator(".current-site")).toContainText(
    "login.aeglo.test",
  );
}
test.beforeEach(async () => {
  app = await launchExtension();
  await createVault(app.page);
  await app.context.route(/^https:\/\/(login|evil)\.aeglo\.test\//, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: route.request().url().endsWith("/empty")
        ? "<!doctype html><h1>No form</h1>"
        : '<!doctype html><form onsubmit="event.preventDefault();document.body.dataset.submitted=\'yes\'"><label>Email<input autocomplete="username"></label><label>Password<input type="password" autocomplete="current-password"></label><button>Sign in</button></form>',
    }),
  );
  site = await app.context.newPage();
  await site.goto(origin + "/signin");
});
test.afterEach(async () => {
  await app?.close();
});

test("popup defaults to exact website matches, keeps usernames hidden and offers All items", async () => {
  await save("Matching account", origin);
  await save("Subdomain account", "https://sub.login.aeglo.test");
  await save("HTTP account", "http://login.aeglo.test");
  await save("Other account", "https://evil.aeglo.test");
  await save("Deleted account", origin, "trash");
  await openPopup();
  const { page } = app;
  await expect(
    page.getByRole("button", { name: "This website", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: /For this website/ }),
  ).toBeVisible();
  await expect(page.locator(".item-row")).toHaveCount(1);
  await expect(page.locator(".item-list")).toContainText("Matching account");
  await expect(page.locator(".item-list")).not.toContainText(
    "private-username",
  );
  await page.screenshot({
    path: "test-results/autofill-matches.png",
    animations: "disabled",
  });
  await page.getByRole("button", { name: "All items", exact: true }).click();
  await expect(page.locator(".item-row")).toHaveCount(4);
  await site.goto("https://evil.aeglo.test/signin");
  await expect(page.locator(".current-site")).toContainText("evil.aeglo.test");
  await expect(page.locator(".item-row")).toHaveCount(1);
  await expect(page.locator(".item-list")).toContainText("Other account");
});

test("website enablement leaves autosave off and submissions are not offered for saving", async () => {
  const state = await snapshot(app.page);
  expect(
    (
      await rpc(app.page, {
        action: "preferences",
        preferences: { ...state.data!.preferences, autosave: false },
      })
    ).ok,
  ).toBe(true);
  await openPopup();
  const { page } = app;
  await expect(
    page.getByRole("heading", { name: "No matching login", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".site-autosave-status")).toContainText(
    "Autosave off",
  );
  await page
    .getByRole("button", { name: "Enable Aeglo on this site", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Website enabled", exact: true }),
  ).toBeDisabled();
  expect((await snapshot(page)).data?.preferences.autosave).toBe(false);
  await site
    .getByLabel("Email", { exact: true })
    .fill("synthetic-no-save@aeglo.test");
  await site
    .getByLabel("Password", { exact: true })
    .fill("synthetic-no-save-password-42!");
  await site.getByRole("button", { name: "Sign in", exact: true }).click();
  const candidate = await rpc(page, { action: "pending" });
  expect(candidate.ok && candidate.value).toBeNull();
  await page
    .getByRole("button", { name: "Manage autosave", exact: true })
    .click();
  await expect(
    page.getByLabel("Offer to save submitted logins", { exact: true }),
  ).not.toBeChecked();
});

test("autofill shows pending, success/reset and an actionable failure without submitting", async () => {
  const item = await save("Feedback account", origin);
  await openPopup();
  const { page } = app;
  await page.evaluate(() => {
    const runtime = (
      globalThis as unknown as {
        chrome: {
          runtime: {
            sendMessage: (message: {
              request?: { action?: string };
            }) => Promise<unknown>;
          };
        };
      }
    ).chrome.runtime;
    const original = runtime.sendMessage.bind(runtime);
    runtime.sendMessage = async (message) => {
      const result = await original(message);
      if (message.request?.action === "fill")
        await new Promise((resolve) => setTimeout(resolve, 350));
      return result;
    };
  });
  const fill = page.getByRole("button", { name: "Autofill", exact: true });
  await fill.click();
  await expect(fill).toHaveAttribute("data-fill-state", "pending");
  await expect(fill).toBeDisabled();
  await expect(fill).toHaveAttribute("data-fill-state", "success");
  await expect(fill).toHaveText("Filled");
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
    item.password,
  );
  await expect(site.locator("body")).not.toHaveAttribute(
    "data-submitted",
    "yes",
  );
  await page.screenshot({
    path: "test-results/autofill-success.png",
    animations: "disabled",
  });
  await expect(fill).toHaveAttribute("data-fill-state", "idle", {
    timeout: 5000,
  });
  await site.goto(origin + "/empty");
  await fill.click();
  await expect(page.getByRole("alert")).toContainText(
    "No unambiguous visible fields",
  );
  await expect(fill).toHaveAttribute("data-fill-state", "idle");
  await page.screenshot({
    path: "test-results/autofill-error.png",
    animations: "disabled",
  });
});

test("OTP, confirmed card and generated-password controls acknowledge only completed fills", async () => {
  const login = await save("One-time account", origin);
  expect(
    (
      await rpc(app.page, {
        action: "save",
        item: { ...login, totp: "JBSWY3DPEHPK3PXP" },
      })
    ).ok,
  ).toBe(true);
  const card = itemSchema.parse({
    id: crypto.randomUUID(),
    type: "card",
    title: "Payment card",
    fields: [
      { name: "Cardholder", kind: "text", value: "Synthetic Holder" },
      { name: "Card number", kind: "secret", value: "4111111111111111" },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  expect((await rpc(app.page, { action: "save", item: card })).ok).toBe(true);
  await app.context.route(origin + "/tools", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><form><label>Code<input autocomplete="one-time-code"></label><label>Cardholder<input autocomplete="cc-name"></label><label>Card number<input autocomplete="cc-number"></label><label>New password<input type="password" autocomplete="new-password"></label><label>Confirm password<input type="password" autocomplete="new-password"></label></form>',
    }),
  );
  await site.goto(origin + "/tools");
  await openPopup();
  const { page } = app;
  await page
    .locator(".item-select")
    .filter({ hasText: "One-time account" })
    .click();
  const otp = page.getByRole("button", {
    name: "Fill authenticator code",
    exact: true,
  });
  await otp.click();
  await expect(otp).toHaveAttribute("data-fill-state", "success");
  await expect(site.getByLabel("Code", { exact: true })).toHaveValue(/^\d{6}$/);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "All items", exact: true }).click();
  await page
    .locator(".item-select")
    .filter({ hasText: "Payment card" })
    .click();
  await page
    .getByRole("button", { name: "Fill on current website", exact: true })
    .click();
  await expect(site.getByLabel("Card number", { exact: true })).toHaveValue("");
  await site.goto("https://evil.aeglo.test/signin");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await site.goto(origin + "/tools");
  await expect(page.locator(".current-site")).toContainText("login.aeglo.test");
  await page.getByRole("button", { name: "All items", exact: true }).click();
  await page
    .locator(".item-select")
    .filter({ hasText: "Payment card" })
    .click();
  await page
    .getByRole("button", { name: "Fill on current website", exact: true })
    .click();
  const confirm = page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm autofill", exact: true });
  await confirm.click();
  await expect(confirm).toHaveAttribute("data-fill-state", "success");
  await expect(site.getByLabel("Card number", { exact: true })).toHaveValue(
    "4111111111111111",
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  await page.getByRole("button", { name: "Generator", exact: true }).click();
  const generated = await page.locator(".generated-output code").innerText();
  const fill = page.getByRole("button", {
    name: `Fill new password on ${origin}`,
    exact: true,
  });
  await fill.click();
  await expect(fill).toHaveAttribute("data-fill-state", "success");
  await expect(site.getByLabel("New password", { exact: true })).toHaveValue(
    generated,
  );
  await expect(
    site.getByLabel("Confirm password", { exact: true }),
  ).toHaveValue(generated);
  await expect(
    page.getByRole("button", { name: "Copy password", exact: true }),
  ).toHaveAttribute("data-copied", "false");
});
