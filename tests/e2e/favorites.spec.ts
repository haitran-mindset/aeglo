import { test, expect } from "@playwright/test";
import { launchExtension, createVault, rpc } from "./helpers";
import { itemSchema } from "../../core/schema";

test("popup exposes starred items and list rows emphasize titles without usernames", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    for (const title of ["Favorite account", "Other account"])
      expect(
        (
          await rpc(page, {
            action: "save",
            item: itemSchema.parse({
              id: crypto.randomUUID(),
              type: "login",
              title,
              username: "private-list-username@example.invalid",
              password: "synthetic-favorite-secret-42!",
              urls: ["https://example.invalid"],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            }),
          })
        ).ok,
      ).toBe(true);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await expect(page.locator(".item-row")).toHaveCount(2);
    await expect(page.locator(".item-list")).not.toContainText(
      "private-list-username",
    );
    await expect(page.locator(".item-info strong").first()).toHaveCSS(
      "font-weight",
      "650",
    );
    await page
      .locator(".item-select")
      .filter({ hasText: "Favorite account" })
      .click();
    await expect(page.locator(".item-detail")).toContainText(
      "private-list-username@example.invalid",
    );
    await page
      .getByRole("button", { name: "Toggle favorite", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Toggle favorite", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    const favorites = page.getByRole("button", {
      name: "Favorites",
      exact: true,
    });
    await expect(favorites).toContainText("1");
    await favorites.click();
    await expect(favorites).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".item-row")).toHaveCount(1);
    await expect(page.locator(".item-list")).toContainText("Favorite account");
    await expect(page.locator(".item-list")).not.toContainText("Other account");
    await page.screenshot({
      path: "test-results/favorites-popup.png",
      animations: "disabled",
    });
    await page.reload();
    await favorites.click();
    await expect(page.locator(".item-row")).toHaveCount(1);
    await page.getByRole("button", { name: "All items", exact: true }).click();
    await expect(page.locator(".item-row")).toHaveCount(2);
    await page
      .locator(".item-select")
      .filter({ hasText: "Favorite account" })
      .click();
    await page
      .getByRole("button", { name: "Toggle favorite", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Toggle favorite", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await favorites.click();
    await expect(
      page.getByRole("heading", { name: "No favorites yet", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".item-row")).toHaveCount(0);
  } finally {
    await app.close();
  }
});
