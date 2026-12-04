import { test, expect } from "@playwright/test";
import { launchExtension, createVault, rpc, snapshot, master } from "./helpers";
import { itemSchema } from "../../core/schema";

let app: Awaited<ReturnType<typeof launchExtension>>;
const title = "Design fixture";
const password = "synthetic-detail-password-42!";
test.beforeEach(async () => {
  app = await launchExtension();
  await createVault(app.page);
  const saved = await rpc(app.page, {
    action: "save",
    item: itemSchema.parse({
      id: crypto.randomUUID(),
      type: "login",
      title,
      username: "synthetic@example.invalid",
      password,
      urls: ["https://login.aeglo.test"],
      totp: "JBSWY3DPEHPK3PXP",
      notes: "A private synthetic note",
      folder: "Personal",
      tags: ["work"],
      fields: [
        { name: "Recovery", kind: "secret", value: "synthetic-recovery" },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  });
  expect(saved.ok).toBe(true);
});
test.afterEach(async () => {
  await app?.close();
});

test("row action menu offers edit/delete, detail retains masking and footer remains usable", async () => {
  const { page } = app;
  await page.reload();
  await page
    .getByRole("button", { name: `Actions for ${title}`, exact: true })
    .click();
  await expect(page.getByRole("menuitem")).toHaveCount(2);
  await expect(page.getByRole("menu")).toHaveCSS("border-top-width", "0px");
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog
    .getByLabel("Title", { exact: true })
    .fill("Updated design fixture");
  await dialog.getByRole("button", { name: "Save item", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Updated design fixture", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".detail-fields")).not.toContainText(password);
  await page
    .getByRole("button", { name: "Show Password", exact: true })
    .click();
  await expect(page.locator(".detail-fields")).toContainText(password);
  await page
    .getByRole("button", { name: "Hide Password", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Copy username", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Copy username", exact: true }),
  ).toHaveAttribute("data-copied", "true");
  await expect(
    page.getByText("Copied to clipboard", { exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: "test-results/item-detail-dashboard.png",
    animations: "disabled",
  });
  await page.setViewportSize({ width: 400, height: 600 });
  await page.goto(app.root + "/popup.html");
  await page.locator(".item-select").click();
  await expect(
    page.getByRole("heading", { name: "Updated design fixture", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".footer-wave path")).toHaveCount(1);
  const activeNav = page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("button", { name: "Vault", exact: true });
  await expect(activeNav).toHaveAttribute("aria-current", "page");
  expect(
    await activeNav.evaluate((el) => getComputedStyle(el, "::after").display),
  ).toBe("none");
  await expect(page.locator(".item-count")).toHaveText("1");
  const detail = page.locator(".detail-panel");
  await detail.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(
    page.getByRole("button", { name: "Move to trash", exact: true }),
  ).toBeInViewport();
  await page.screenshot({
    path: "test-results/item-detail-popup-bottom.png",
    animations: "disabled",
  });
  await detail.evaluate((el) => {
    el.scrollTop = 0;
  });
  await page.screenshot({
    path: "test-results/item-detail-popup.png",
    animations: "disabled",
  });
  await page.locator("html").evaluate((el) => {
    el.dataset.theme = "dark";
  });
  await page.screenshot({
    path: "test-results/item-detail-popup-dark.png",
    animations: "disabled",
  });
  await page.locator("html").evaluate((el) => {
    el.dataset.theme = "light";
  });
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Actions for Updated design fixture",
      exact: true,
    })
    .click();
  await page.screenshot({
    path: "test-results/item-actions.png",
    animations: "disabled",
  });
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await expect
    .poll(async () => (await snapshot(page)).data?.items[0]?.status)
    .toBe("trash");
  await page.getByRole("button", { name: "Add new item", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(app.root + "/vault.html");
  await page.getByRole("button", { name: "Trash", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Actions for Updated design fixture",
      exact: true,
    })
    .click();
  await page
    .getByRole("menuitem", { name: "Delete forever", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  expect((await snapshot(page)).data?.items[0]?.status).toBe("trash");
  await page
    .getByRole("button", {
      name: "Actions for Updated design fixture",
      exact: true,
    })
    .click();
  await page
    .getByRole("menuitem", { name: "Delete forever", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Confirm master password")
    .fill(master);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete forever", exact: true })
    .click();
  await expect
    .poll(async () => (await snapshot(page)).data?.items.length)
    .toBe(0);
});

test("redesigned autofill shows website context and fills from the list without submitting", async () => {
  const { page, context } = app;
  await context.route("https://login.aeglo.test/signin", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><form onsubmit="event.preventDefault();document.body.dataset.submitted=\'yes\'"><label>Email<input autocomplete="username"></label><label>Password<input type="password" autocomplete="current-password"></label><button>Sign in</button></form>',
    }),
  );
  const site = await context.newPage();
  await site.goto("https://login.aeglo.test/signin");
  await site.bringToFront();
  await page.setViewportSize({ width: 400, height: 600 });
  await page.goto(app.root + "/popup.html");
  await expect(page.locator(".current-site")).toContainText("login.aeglo.test");
  await expect(
    page.getByRole("button", { name: `Actions for ${title}`, exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/autofill-list.png",
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Autofill", exact: true }).click();
  await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
    password,
  );
  await expect(site.locator("body")).not.toHaveAttribute(
    "data-submitted",
    "yes",
  );
  await page.locator(".item-select").click();
  await expect(
    page.getByRole("region", { name: "Autofill", exact: true }),
  ).toContainText("login.aeglo.test");
  await page.screenshot({
    path: "test-results/autofill-detail.png",
    animations: "disabled",
  });
});
