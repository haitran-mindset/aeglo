import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  chooseSelect,
  snapshot,
} from "./helpers";

test("Custom tile stays visible in compact layouts and item type icons preserve keyboard selection", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.goto(app.root + "/popup.html");
    for (const width of [400, 360]) {
      await page.setViewportSize({ width, height: 600 });
      await page.goto(
        app.root + (width === 360 ? "/sidepanel.html" : "/popup.html"),
      );
      const grid = page.locator(".category-grid");
      await expect(grid.locator(".category")).toHaveCount(5);
      const custom = grid.getByRole("button", {
        name: "Create custom item",
        exact: true,
      });
      await expect(custom).toBeInViewport();
      expect(
        await grid.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
      const bounds = await custom.boundingBox();
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    }
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    for (const theme of ["light", "dark"]) {
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
      }, theme);
      await page.screenshot({
        path: `test-results/custom-tile-${theme}.png`,
        animations: "disabled",
      });
    }
    await page
      .getByRole("button", { name: "Create custom item", exact: true })
      .click();
    const dialog = page.getByRole("dialog"),
      type = dialog.getByLabel("Item type", { exact: true });
    await expect(type).toContainText("Custom secret");
    await expect(type.locator(".select-option-label > svg")).toHaveCount(1);
    await expect(
      dialog.getByLabel("Item template", { exact: true }),
    ).toBeVisible();
    await type.click();
    const options = page.getByRole("option");
    await expect(options).toHaveCount(8);
    for (const option of await options.all())
      await expect(option.locator(".select-option-label > svg")).toHaveCount(1);
    await page.screenshot({
      path: "test-results/item-type-icons.png",
      animations: "disabled",
    });
    await page.keyboard.press("Escape");
    await expect(type).toBeFocused();
    await type.press("Enter");
    await expect(
      page.getByRole("option", { name: "Custom secret", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Home");
    await expect(
      page.getByRole("option", { name: "Password", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(type).toContainText("Password");
    await chooseSelect(type, "custom");
    await dialog
      .getByLabel("Title", { exact: true })
      .fill("Custom tile fixture");
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    expect((await snapshot(page)).data?.items[0]?.type).toBe("custom");
  } finally {
    await app.close();
  }
});
