import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  chooseSelect,
  snapshot,
} from "./helpers";

test("compact popup editor keeps URL rows, chips, folder, favorite and optional data when collapsed", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page
      .getByRole("button", { name: "Add new item", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("button", { name: /^Two-factor authentication/ }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(
      dialog.getByLabel("Authenticator secret or otpauth URI"),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: /^Custom fields/ }),
    ).toHaveAttribute("aria-expanded", "false");
    await dialog.getByLabel("Title", { exact: true }).fill("Compact synthetic");
    await dialog
      .getByLabel("Username or email")
      .fill("synthetic@example.invalid");
    await dialog
      .getByLabel("Password", { exact: true })
      .fill("synthetic-popup-password-42!");
    await dialog
      .getByLabel("Website URL", { exact: true })
      .fill("https://example.invalid");
    await dialog.getByRole("button", { name: "Add another website" }).click();
    await dialog
      .getByLabel("Website URL 2", { exact: true })
      .fill("https://second.invalid");
    await dialog.getByRole("button", { name: "Add another website" }).click();
    await dialog
      .getByLabel("Website URL 3", { exact: true })
      .fill("https://removed.invalid");
    await dialog.getByRole("button", { name: "Remove website 3" }).click();
    await dialog
      .getByRole("button", { name: "Add to favorites", exact: true })
      .click();
    await expect(
      dialog.getByRole("button", { name: "Add to favorites", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: "test-results/compact-editor.png" });
    const type = dialog.getByLabel("Item type", { exact: true });
    await expect(type).toHaveCSS("border-top-width", "0px");
    await type.focus();
    await type.press("ArrowDown");
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByRole("listbox")).toHaveCSS(
      "border-top-width",
      "0px",
    );
    const bounds = await page.getByRole("listbox").boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(400);
    await page.screenshot({ path: "test-results/compact-dropdown.png" });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await expect(type).toBeFocused();
    await dialog.getByRole("button", { name: /^Organization/ }).click();
    await dialog.getByRole("button", { name: "Create folder" }).click();
    await dialog.getByLabel("New folder name").fill("Personal");
    await dialog.getByRole("button", { name: "Done", exact: true }).click();
    await chooseSelect(dialog.getByLabel("Folder", { exact: true }), "");
    await chooseSelect(
      dialog.getByLabel("Folder", { exact: true }),
      "Personal",
    );
    await dialog.getByLabel("Tags", { exact: true }).fill("work, personal");
    await dialog.getByLabel("Tags", { exact: true }).press("Enter");
    await dialog
      .getByRole("button", { name: "Remove tag work", exact: true })
      .click();
    await dialog.getByLabel("Tags", { exact: true }).fill("pending");
    await dialog.getByRole("button", { name: /^Notes/ }).click();
    await dialog
      .getByLabel("Notes", { exact: true })
      .fill("Retained while collapsed");
    await dialog.getByRole("button", { name: /^Notes/ }).click();
    await dialog
      .getByRole("button", { name: /^Two-factor authentication/ })
      .click();
    await dialog
      .getByLabel("Authenticator secret or otpauth URI")
      .fill("JBSWY3DPEHPK3PXP");
    await expect(
      dialog.getByRole("button", { name: "Import QR Code", exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: /^Two-factor authentication/ })
      .click();
    await dialog.getByRole("button", { name: /^Organization/ }).click();
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    const stored = (await snapshot(page)).data?.items[0];
    expect(stored).toMatchObject({
      urls: ["https://example.invalid", "https://second.invalid"],
      tags: ["personal", "pending"],
      folder: "Personal",
      favorite: true,
      notes: "Retained while collapsed",
      totp: "JBSWY3DPEHPK3PXP",
    });
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(
      page.getByRole("button", { name: /^Two-factor authentication/ }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("Notes", { exact: true })).toHaveValue(
      "Retained while collapsed",
    );
    await expect(page.getByLabel("Website URL 2", { exact: true })).toHaveValue(
      "https://second.invalid",
    );
  } finally {
    await app.close();
  }
});
