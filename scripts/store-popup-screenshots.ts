// Capture real popup UI with synthetic data, then arrange unmodified captures for the store.
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  rpc,
  snapshot,
} from "../tests/e2e/helpers";
import { itemSchema } from "../core/schema";
const output = resolve("docs/store/screenshots");
await mkdir(output + "/raw", { recursive: true });
const app = await launchExtension(false);
try {
  const { page, context } = app;
  await createVault(page, "Personal vault", "synthetic-store-vault-password!");
  for (const [title, username, url] of [
    ["GitHub", "alex@example.com", "https://github.com"],
    ["Figma", "alex@example.com", "https://figma.com"],
    ["Notion", "alex@example.com", "https://notion.so"],
    ["Google", "alex@example.com", "https://accounts.google.com"],
  ] as const) {
    const response = await rpc(page, {
      action: "save",
      item: itemSchema.parse({
        id: crypto.randomUUID(),
        type: "login",
        title,
        username,
        password: `Synthetic-${title}-demo-password-42!`,
        totp:
          title === "GitHub" || title === "Google"
            ? "JBSWY3DPEHPK3PXP"
            : undefined,
        urls: [url],
        favorite: title === "GitHub",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    });
    if (!response.ok) throw new Error(response.error);
  }
  const captures: Record<string, string[]> = {};
  for (const theme of ["light", "dark"] as const) {
    const state = await snapshot(page);
    const result = await rpc(page, {
      action: "preferences",
      preferences: { ...state.data!.preferences, theme },
    });
    if (!result.ok) throw new Error(result.error);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await expect(
      page.getByText("Vault unlocked", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    async function capture(name: string) {
      await page.evaluate(() => document.fonts.ready);
      const path = `${output}/raw/${name}-${theme}.png`;
      await page.screenshot({ path, animations: "disabled" });
      (captures[name] ??= []).push(path);
    }
    await capture("01-vault");
    await page
      .getByRole("button", { name: "Add new item", exact: true })
      .click();
    await page.getByLabel("Title", { exact: true }).fill("GitHub Personal");
    await page
      .getByLabel("Username or email", { exact: true })
      .fill("alex@example.com");
    await page
      .getByLabel("Password", { exact: true })
      .fill("synthetic-demo-password-42!");
    await page
      .getByLabel("Website URL", { exact: true })
      .fill("https://github.com");
    await capture("02-item-editor");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    for (const [menu, name, heading] of [
      ["Generator", "03-generator", "Password generator"],
      ["Security", "04-security", "Security overview"],
      ["Settings", "05-settings", "Settings"],
      ["Authenticator", "06-authenticator", "Authenticator"],
    ] as const) {
      await page.getByRole("button", { name: menu, exact: true }).click();
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();
      await capture(name);
    }
  }
  const canvas = await context.newPage();
  await canvas.setViewportSize({ width: 1280, height: 800 });
  for (const [name, paths] of Object.entries(captures)) {
    const sources = await Promise.all(
      paths.map(
        async (path) =>
          "data:image/png;base64," + (await readFile(path)).toString("base64"),
      ),
    );
    await canvas.setContent(
      `<html><head><style>*{box-sizing:border-box}body{margin:0;width:1280px;height:800px;background:#eeece6;display:flex;gap:64px;align-items:center;justify-content:center}img{width:400px;height:600px;display:block;border-radius:18px;box-shadow:0 12px 36px #29251c24}</style></head><body>${sources.map((src) => `<img src="${src}">`).join("")}</body></html>`,
    );
    await canvas
      .locator("img")
      .evaluateAll((images) =>
        Promise.all(
          images.map((image) => (image as HTMLImageElement).decode()),
        ),
      );
    await canvas.screenshot({
      path: `${output}/${name}.jpg`,
      type: "jpeg",
      quality: 96,
    });
    console.log(`Saved ${name}.jpg (1280x800, real popup light/dark)`);
  }
} finally {
  await app.close();
}
