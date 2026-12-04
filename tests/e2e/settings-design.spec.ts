import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  openSettings,
  chooseSelect,
  snapshot,
} from "./helpers";

test("settings adapts to popup and dashboard; file buttons retain selection and retry behavior", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page, "Personal vault");
    await openSettings(page);
    await chooseSelect(
      page.getByLabel("Default view", { exact: true }),
      "settings",
    );
    expect((await snapshot(page)).data?.preferences.defaultView).toBe(
      "settings",
    );
    const autosave = page.getByLabel("Offer to save submitted logins", {
      exact: true,
    });
    await expect(autosave).toBeChecked();
    await autosave.click();
    await expect
      .poll(async () => (await snapshot(page)).data?.preferences.autosave)
      .toBe(false);
    await expect(autosave).not.toBeChecked();
    await autosave.click();
    await expect
      .poll(async () => (await snapshot(page)).data?.preferences.autosave)
      .toBe(true);
    await expect(autosave).toBeChecked();
    for (const compact of [false, true]) {
      await page.setViewportSize({
        width: compact ? 400 : 1280,
        height: compact ? 600 : 900,
      });
      await page.goto(app.root + (compact ? "/popup.html" : "/vault.html"));
      await expect(
        page.getByRole("heading", { name: "Settings", exact: true }),
      ).toBeVisible();
      for (const theme of ["light", "dark"]) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, theme);
        await page.locator(".workspace-content").evaluate((el) => {
          el.scrollTop = 0;
        });
        expect(
          await page
            .locator(".settings-page")
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        for (const control of await page
          .locator(".settings-page [data-slot='select-trigger']")
          .all()) {
          const box = await control.boundingBox();
          expect(box!.x + box!.width).toBeLessThanOrEqual(compact ? 400 : 1280);
        }
        await page.screenshot({
          path: `test-results/settings-${compact ? "popup" : "dashboard"}-${theme}.png`,
          animations: "disabled",
        });
      }
    }
    await page
      .getByRole("button", { name: "Import passwords", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    const pick = dialog.getByRole("button", { name: /^Choose file/ });
    const chooserPromise = page.waitForEvent("filechooser");
    await pick.focus();
    await page.keyboard.press("Enter");
    const chooser = await chooserPromise;
    const file = {
      name: "a-long-password-export-name-for-layout-testing.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("title,username,password\nSynthetic,user,secret"),
    };
    await chooser.setFiles(file);
    await expect(dialog.locator(".file-picker-name")).toHaveText(file.name);
    await expect(
      dialog.getByRole("button", { name: /^Choose another file/ }),
    ).toBeVisible();
    await expect(dialog.getByLabel("Select file")).toHaveValue("");
    await dialog.getByLabel("Select file").setInputFiles(file);
    await expect(dialog.locator(".file-picker-name")).toHaveText(file.name);
    const overflow = await dialog.evaluate((el) => ({
      scroll: el.scrollWidth,
      client: el.clientWidth,
      wide: Array.from(el.querySelectorAll("*"))
        .filter(
          (child) =>
            child.getBoundingClientRect().right >
            el.getBoundingClientRect().right,
        )
        .map((child) => ({
          tag: child.tagName,
          cls: child.className,
          width: child.getBoundingClientRect().width,
        })),
    }));
    expect(overflow.scroll, JSON.stringify(overflow)).toBeLessThanOrEqual(
      overflow.client,
    );
    await page.screenshot({
      path: "test-results/file-picker-import.png",
      animations: "disabled",
    });
    await dialog.getByLabel("Select file").setInputFiles({
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from("not json"),
    });
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /^Choose another file/ }),
    ).toBeEnabled();
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await page
      .getByRole("button", { name: "Restore backup", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByLabel("Select file"),
    ).toHaveAttribute("accept", ".aeglo,.json");
    await expect(
      page.getByRole("dialog").getByRole("button", { name: /^Choose file/ }),
    ).toBeVisible();
  } finally {
    await app.close();
  }
});
