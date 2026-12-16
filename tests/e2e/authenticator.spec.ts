import { test, expect } from "@playwright/test";
import QRCode from "qrcode";
import { buildOtpAuthMigrationBatches } from "../../core/totp-migration";
import { launchExtension, createVault, master } from "./helpers";

const TOTP_SECRET = "JBSWY3DPEHPK3PXP";

test("authenticator view, header side panel button, and password-verified QR export", async () => {
  const app = await launchExtension();
  try {
    await createVault(app.page);
    const popup = await app.context.newPage();
    await popup.setViewportSize({ width: 400, height: 600 });
    await popup.goto(app.root + "/popup.html");

    await expect(
      popup.getByRole("button", { name: "Open browser side panel" }),
    ).toBeVisible();

    await popup.getByRole("button", { name: "Authenticator" }).click();
    await expect(
      popup.getByRole("heading", { name: "Authenticator" }),
    ).toBeVisible();

    await popup.getByRole("button", { name: "Add manually" }).click();
    await popup.getByLabel("Service / Title").fill("GitHub");
    await popup
      .getByLabel("Account / Username (optional)")
      .fill("alice@example.com");
    await popup.getByLabel("Secret key or otpauth:// URI").fill(TOTP_SECRET);
    await popup.getByRole("button", { name: "Save authenticator" }).click();

    await expect(popup.getByText("GitHub")).toBeVisible();
    await expect(popup.locator(".auth-otp-code")).toHaveText(/^\d{3} \d{3}$/);
    await expect(popup.locator(".auth-otp-card progress")).toHaveCount(0);
    await expect(
      popup.getByRole("button", { name: "Fill", exact: true }),
    ).toHaveCount(0);

    await popup.getByRole("button", { name: "Edit GitHub" }).click();
    await popup.getByLabel("Service / Title").fill("GitHub Work");
    await popup.getByRole("button", { name: "Save authenticator" }).click();
    await expect(popup.getByText("GitHub Work")).toBeVisible();
    await popup.getByRole("button", { name: "Edit GitHub Work" }).click();
    await popup.getByLabel("Service / Title").fill("GitHub");
    await popup.getByRole("button", { name: "Save authenticator" }).click();
    await expect(popup.getByText("GitHub", { exact: true })).toBeVisible();

    // Standalone authenticator entries should not appear in Home / Vault Passwords
    await popup.getByRole("button", { name: "Vault", exact: true }).click();
    await expect(popup.getByText("GitHub")).toHaveCount(0);
    await popup.getByRole("button", { name: "Authenticator" }).click();
    await expect(popup.getByText("GitHub")).toBeVisible();

    await popup.getByRole("button", { name: "Export QR", exact: true }).click();
    await popup.getByLabel("Master password").fill(master);
    await popup.getByRole("button", { name: "Verify and show QR" }).click();
    const qrImage = popup.getByAltText("Authenticator QR for GitHub");
    await expect(qrImage).toBeVisible();
    await expect(qrImage).toHaveAttribute("src", /^data:image\/png;base64,/);
    await popup.getByRole("button", { name: "Done" }).click();

    await popup.getByRole("button", { name: "Export QR", exact: true }).click();
    await popup.getByLabel("Master password").fill("wrong-password");
    await popup.getByRole("button", { name: "Verify and show QR" }).click();
    await expect(popup.getByRole("alert")).toBeVisible();
    await popup.getByRole("button", { name: "Cancel" }).click();

    const [migrationUri] = buildOtpAuthMigrationBatches([
      {
        input: TOTP_SECRET,
        issuer: "Cloudflare",
        label: "ops@example.com",
      },
    ]);
    const qrBuffer = await QRCode.toBuffer(migrationUri!, {
      type: "png",
      width: 240,
      margin: 2,
    });
    await popup.locator('input[type="file"]').setInputFiles({
      name: "ga-migration.png",
      mimeType: "image/png",
      buffer: qrBuffer,
    });
    await expect(
      popup.getByRole("heading", {
        name: "Import Google Authenticator accounts",
      }),
    ).toBeVisible();
    await expect(popup.getByText("Cloudflare")).toBeVisible();
    await popup.getByRole("button", { name: "Import selected" }).click();
    await expect(popup.getByText("Cloudflare")).toBeVisible();

    await popup.getByRole("button", { name: "Delete Cloudflare" }).click();
    await popup.getByRole("button", { name: "Move to Trash" }).click();
    await expect(popup.getByText("Cloudflare")).toHaveCount(0);
  } finally {
    await app.close();
  }
});
