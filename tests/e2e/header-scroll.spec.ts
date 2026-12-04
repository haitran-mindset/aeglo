import { test, expect } from "@playwright/test";
import { launchExtension, createVault, rpc } from "./helpers";
import { itemSchema } from "../../core/schema";

test("header stays visible while scrolling popup/dashboard with themed scrollbars and working actions", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page, "Personal vault");
    for (let index = 0; index < 30; index++) {
      const saved = await rpc(page, {
        action: "save",
        item: itemSchema.parse({
          id: crypto.randomUUID(),
          type: "note",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          title: `Scroll fixture ${index}`,
          notes: "Synthetic scroll fixture",
        }),
      });
      expect(saved.ok).toBe(true);
    }
    for (const compact of [false, true]) {
      await page.setViewportSize({
        width: compact ? 400 : 1280,
        height: compact ? 600 : 800,
      });
      await page.goto(app.root + (compact ? "/popup.html" : "/vault.html"));
      const header = page.locator(".topbar");
      await expect(header).toBeVisible();
      for (const theme of ["light", "dark"]) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        const content = page.locator(".workspace-content");
        await content.evaluate((el) => {
          el.scrollTop = 700;
        });
        await expect
          .poll(() => content.evaluate((el) => el.scrollTop))
          .toBeGreaterThan(300);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        const headerBounds = await header.boundingBox();
        const contentBounds = await content.boundingBox();
        expect(contentBounds!.y).toBeGreaterThanOrEqual(
          headerBounds!.y + headerBounds!.height,
        );
        if (compact) {
          expect(
            await page.locator(".compact").evaluate((el) => el.scrollTop),
          ).toBe(0);
          const footerBounds = await page
            .getByRole("navigation", { name: "Main navigation" })
            .boundingBox();
          expect(contentBounds!.y + contentBounds!.height).toBeLessThanOrEqual(
            footerBounds!.y,
          );
          expect(Math.round(footerBounds!.y + footerBounds!.height)).toBe(600);
        }
        await expect
          .poll(async () => Math.round((await header.boundingBox())!.y))
          .toBe(0);
        await expect(
          header.getByRole("button", { name: "Lock vault", exact: true }),
        ).toBeInViewport();
        const scrollbar = await page
          .locator(".workspace-content")
          .evaluate((el) => ({
            width: getComputedStyle(el).scrollbarWidth,
            color: getComputedStyle(el).scrollbarColor,
          }));
        expect(scrollbar.width).toBe("thin");
        expect(scrollbar.color).not.toBe("auto");
        await page.screenshot({
          animations: "disabled",
          path: `test-results/header-${compact ? "popup" : "dashboard"}-${theme}.png`,
        });
      }
      if (compact) {
        await header
          .getByRole("button", { name: "Switch vault", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
      await header
        .getByRole("button", { name: "Search vault", exact: true })
        .click();
      await expect(
        page.getByRole("textbox", { name: "Search vault", exact: true }),
      ).toBeFocused();
    }
    await page.getByRole("button", { name: "Lock vault", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Unlock vault", exact: true }),
    ).toBeVisible();
  } finally {
    await app.close();
  }
});
