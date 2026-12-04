import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  rpc,
  snapshot,
  openSettings,
  chooseSelect,
} from "./helpers";
import { itemSchema } from "../../core/schema";

test("English UI dates stay English in a Vietnamese browser and respect ISO preference", async () => {
  const app = await launchExtension(true, "vi-VN");
  try {
    const { page } = app;
    await createVault(page);
    expect(
      await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().locale),
    ).toBe("vi-VN");
    const item = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "login",
      title: "English date fixture",
      password: "synthetic-first-password",
      urls: ["https://example.invalid"],
      createdAt: 1,
      updatedAt: 1,
    });
    expect((await rpc(page, { action: "save", item })).ok).toBe(true);
    expect(
      (
        await rpc(page, {
          action: "save",
          item: { ...item, password: "synthetic-updated-password" },
        })
      ).ok,
    ).toBe(true);
    let state = await snapshot(page);
    expect(
      (
        await rpc(page, {
          action: "preferences",
          preferences: {
            ...state.data!.preferences,
            lastBackupRequestedAt: Date.UTC(2026, 11, 4, 12, 34, 56),
          },
        })
      ).ok,
    ).toBe(true);
    await page.reload();
    await page.locator(".item-select").filter({ hasText: item.title }).click();
    const timeline = page.getByRole("region", { name: "Item history" });
    await timeline.getByText("View item history", { exact: true }).click();
    await expect(timeline.locator("time").first()).toHaveText(
      /^[A-Z][a-z]{2} \d{1,2}, \d{4}, .*(AM|PM)$/,
    );
    await openSettings(page);
    await expect(page.getByLabel("Date format", { exact: true })).toContainText(
      "English (local time)",
    );
    await expect(page.locator(".backup-summary")).toContainText(
      /Dec \d{1,2}, 2026/,
    );
    await chooseSelect(page.getByLabel("Date format", { exact: true }), "iso");
    await expect(page.getByLabel("Date format", { exact: true })).toContainText(
      "ISO 8601",
    );
    await expect(page.locator(".backup-summary")).toContainText(
      "2026-12-04T12:34:56.000Z",
    );
    await page.getByRole("button", { name: "Security", exact: true }).click();
    await page
      .getByRole("button", { name: "Check integrity", exact: true })
      .click();
    await expect(
      page.locator(".health-section").getByRole("status"),
    ).toContainText(/\d{4}-\d{2}-\d{2}T/);
    await page.getByText(/^View activity/).click();
    await expect(page.locator(".activity-history time").first()).toHaveText(
      /^\d{4}-\d{2}-\d{2}T/,
    );
    state = await snapshot(page);
    expect(state.data?.items[0]?.password).toBe("synthetic-updated-password");
  } finally {
    await app.close();
  }
});
