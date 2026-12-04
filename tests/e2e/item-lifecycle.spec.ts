import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  rpc,
  snapshot,
  chooseSelect,
  openSettings,
  master,
  unlock,
} from "./helpers";
import { itemSchema } from "../../core/schema";

test("encrypted timeline restores prior content after verification and history settings persist", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    const item = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "login",
      title: "Timeline fixture",
      password: "original-private-password",
      urls: ["https://example.invalid"],
      createdAt: 1,
      updatedAt: 1,
    });
    expect((await rpc(page, { action: "save", item })).ok).toBe(true);
    await page.reload();
    await page
      .locator(".item-select")
      .filter({ hasText: "Timeline fixture" })
      .click();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    let dialog = page.getByRole("dialog");
    await dialog
      .getByLabel("Password", { exact: true })
      .fill("updated-private-password");
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    dialog = page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: /^Two-factor authentication/ })
      .click();
    await dialog
      .getByLabel("Authenticator secret or otpauth URI")
      .fill("JBSWY3DPEHPK3PXP");
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    const timeline = page.getByRole("region", { name: "Item history" });
    await timeline.getByText("View item history", { exact: true }).click();
    await expect(timeline).toContainText("Password updated");
    await expect(timeline).toContainText("Two-factor authentication updated");
    await expect(timeline).not.toContainText("original-private-password");
    await expect(timeline).not.toContainText("updated-private-password");
    await timeline.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/item-timeline.png",
      animations: "disabled",
    });
    await timeline
      .getByRole("button", { name: "Restore this version", exact: true })
      .last()
      .click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Confirm master password").fill(master);
    await dialog
      .getByRole("button", { name: "Restore version", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    const state = await snapshot(page);
    expect(state.data!.items[0]?.password).toBe("original-private-password");
    expect(state.data!.items[0]?.totp).toBe("");
    expect(state.data!.items[0]?.history).toHaveLength(3);
    await openSettings(page);
    await chooseSelect(page.getByLabel("Saved versions per item"), "5");
    await chooseSelect(page.getByLabel("Keep history for"), "30");
    await expect
      .poll(
        async () =>
          (await snapshot(page)).data?.preferences.historyRetentionDays,
      )
      .toBe(30);
    await page.reload();
    await openSettings(page);
    await expect(page.getByLabel("Saved versions per item")).toContainText(
      "5 versions",
    );
  } finally {
    await app.close();
  }
});

test("custom templates can be created, applied and deleted without changing existing items", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await openSettings(page);
    await page
      .getByRole("button", { name: "Manage item templates", exact: true })
      .click();
    let dialog = page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: "Create template", exact: true })
      .click();
    await dialog.getByLabel("Template name").fill("Team access");
    await dialog.getByLabel("Template field 1 name").fill("Access key");
    await chooseSelect(dialog.getByLabel("Template field 1 type"), "secret");
    await dialog
      .getByRole("button", { name: "Add template field", exact: true })
      .click();
    await dialog.getByLabel("Template field 2 name").fill("Service URL");
    await chooseSelect(dialog.getByLabel("Template field 2 type"), "url");
    await dialog
      .getByRole("button", { name: "Save template", exact: true })
      .click();
    await expect(
      dialog.getByRole("button", { name: "Edit template Team access" }),
    ).toBeVisible();
    await page.screenshot({
      path: "test-results/custom-item-templates.png",
      animations: "disabled",
    });
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    const templateId = (await snapshot(page)).data!.templates![0]!.id;
    await page.getByRole("button", { name: "New item", exact: true }).click();
    dialog = page.getByRole("dialog");
    await chooseSelect(
      dialog.getByLabel("Item type", { exact: true }),
      "custom",
    );
    await chooseSelect(
      dialog.getByLabel("Item template", { exact: true }),
      templateId,
    );
    await dialog.getByLabel("Title", { exact: true }).fill("Custom team item");
    await dialog
      .getByLabel("Access key value", { exact: true })
      .fill("retained-private-key");
    await dialog
      .getByLabel("Service URL value", { exact: true })
      .fill("https://example.invalid");
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    await page
      .getByRole("navigation", { name: "Vault folders" })
      .getByRole("button", { name: /^All items/ })
      .click();
    await page
      .locator(".item-select")
      .filter({ hasText: "Custom team item" })
      .click();
    await expect(page.locator(".detail-category")).toHaveText("Team access");
    await openSettings(page);
    await page
      .getByRole("button", { name: "Manage item templates", exact: true })
      .click();
    dialog = page.getByRole("dialog");
    await dialog
      .getByRole("button", { name: "Delete template Team access", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "Delete template", exact: true })
      .click();
    await expect(
      dialog.getByText("No templates yet.", { exact: false }),
    ).toBeVisible();
    const data = (await snapshot(page)).data!;
    expect(
      data.items[0]?.fields.find((field) => field.name === "Access key")?.value,
    ).toBe("retained-private-key");
    await dialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await expect(
      page.getByRole("group", { name: "Item shortcuts" }),
    ).not.toContainText("Developer");
  } finally {
    await app.close();
  }
});

test("trash restores before its deadline and is automatically cleaned at next unlock after 30 days", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    const item = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "note",
      title: "Trash lifecycle",
      notes: "private-trash-note",
      createdAt: 1,
      updatedAt: 1,
    });
    expect((await rpc(page, { action: "save", item })).ok).toBe(true);
    expect(
      (await rpc(page, { action: "bulk", ids: [item.id], operation: "trash" }))
        .ok,
    ).toBe(true);
    const first = (await snapshot(page)).data!.items[0]!.trashedAt;
    expect(first).toBeGreaterThan(0);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page
      .getByRole("button", { name: "Filter and sort items", exact: true })
      .click();
    await chooseSelect(page.getByLabel("View", { exact: true }), "trash");
    await expect(page.locator(".trash-retention-note")).toContainText(
      "30 days",
    );
    await page
      .locator(".item-select")
      .filter({ hasText: "Trash lifecycle" })
      .click();
    await expect(page.getByText(/Scheduled for cleanup on/)).toBeVisible();
    await page.screenshot({
      path: "test-results/trash-retention.png",
      animations: "disabled",
    });
    expect(
      (
        await rpc(page, {
          action: "bulk",
          ids: [item.id],
          operation: "restore",
        })
      ).ok,
    ).toBe(true);
    expect((await snapshot(page)).data!.items[0]!.trashedAt).toBeUndefined();
    expect(
      (await rpc(page, { action: "bulk", ids: [item.id], operation: "trash" }))
        .ok,
    ).toBe(true);
    expect((await rpc(page, { action: "lock" })).ok).toBe(true);
    const worker = app.context.serviceWorkers()[0]!;
    await worker.evaluate(() => {
      const future = Date.now() + 31 * 86400000;
      Date.now = () => future;
    });
    await page.reload();
    await unlock(page);
    expect((await snapshot(page)).data!.items).toHaveLength(0);
  } finally {
    await app.close();
  }
});
