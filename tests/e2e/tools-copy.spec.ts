import { test, expect } from "@playwright/test";
import { launchExtension, createVault, rpc } from "./helpers";
import { itemSchema } from "../../core/schema";
import { auditItems } from "../../core/security";

test("copy buttons show a temporary check independently and report clipboard failure without success prose", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    // CDP clicks do not guarantee host OS activity. Isolate this timer test
    // from system-idle locking without changing production defaults.
    const hostIdle = await page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          (
            globalThis as unknown as {
              chrome: {
                idle: {
                  queryState: (
                    seconds: number,
                    done: (value: string) => void,
                  ) => void;
                };
              };
            }
          ).chrome.idle.queryState(60, resolve);
        }),
    );
    test
      .info()
      .annotations.push({ type: "host-idle-state", description: hostIdle });
    const item = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "login",
      title: "Copy fixture",
      username: "synthetic@example.invalid",
      password: "synthetic-copy-password-42!",
      urls: ["https://example.invalid"],
      fields: [
        { name: "Recovery", kind: "secret", value: "synthetic-recovery" },
        { name: "Account", kind: "text", value: "synthetic-account" },
      ],
      totp: "JBSWY3DPEHPK3PXP",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    expect((await rpc(page, { action: "save", item })).ok).toBe(true);
    await page.reload();
    await page.locator(".item-select").click();
    for (const label of [
      "Copy username",
      "Copy Password",
      "Copy URL",
      "Copy Recovery",
      "Copy Account",
      "Copy authenticator code",
    ]) {
      const button = page.getByRole("button", { name: label, exact: true });
      await button.click();
      await expect(button).toHaveAttribute("data-copied", "true");
      await expect(button.locator(".lucide-check")).toHaveCount(1);
    }
    const password = page.getByRole("button", {
      name: "Copy Password",
      exact: true,
    });
    await expect(password).toHaveAttribute("data-copied", "false", {
      timeout: 5000,
    });
    await expect(password.locator(".lucide-copy")).toHaveCount(1);
    await password.click();
    await expect(password).toHaveAttribute("data-copied", "true");
    await expect(password).toHaveAttribute("data-copied", "false", {
      timeout: 5000,
    });
    await expect(
      page.getByText("Copied to clipboard", { exact: true }),
    ).toHaveCount(0);
    await page.evaluate(() =>
      Object.defineProperty(navigator.clipboard, "writeText", {
        configurable: true,
        value: () => Promise.reject(new Error("synthetic clipboard failure")),
      }),
    );
    await password.click();
    await expect(page.getByRole("alert")).toContainText(
      "Clipboard unavailable",
    );
    await expect(password).toHaveAttribute("data-copied", "false");
  } finally {
    await app.close();
  }
});

test("generator modes keep options working and copy feedback expires or clears on regeneration", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page.getByRole("button", { name: "Generator", exact: true }).click();
    await page.getByRole("radio", { name: "PIN", exact: true }).click();
    await expect(page.locator(".generated-output code")).toHaveText(/^\d{6}$/);
    await page.getByRole("radio", { name: "Passphrase", exact: true }).click();
    await expect(page.getByLabel("Separator", { exact: true })).toBeVisible();
    await page.getByRole("radio", { name: "Password", exact: true }).click();
    const copy = page.getByRole("button", {
      name: "Copy password",
      exact: true,
    });
    await copy.click();
    await expect(copy).toHaveAttribute("data-copied", "true");
    await expect(copy).toHaveText("Copy password");
    await expect(copy).toHaveAttribute("data-copied", "false", {
      timeout: 5000,
    });
    await copy.click();
    await expect(copy).toHaveAttribute("data-copied", "true");
    await page
      .getByRole("button", { name: "Regenerate password", exact: true })
      .click();
    await expect(copy).toHaveAttribute("data-copied", "false");
    await page.screenshot({
      path: "test-results/generator-redesign.png",
      animations: "disabled",
    });
    await page
      .getByRole("button", { name: "Use in new item", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByLabel("Password", { exact: true }),
    ).not.toHaveValue("");
  } finally {
    await app.close();
  }
});

test("segmented master guidance and security metrics reflect local item findings", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await page
      .getByRole("button", { name: "Create your vault", exact: true })
      .click();
    const password = page.getByLabel("Master password", { exact: true });
    await expect(page.getByRole("meter")).toHaveAttribute("aria-valuenow", "0");
    await password.fill("synthetic-master");
    await expect(page.locator(".master-strength > span")).toHaveCount(5);
    await expect(
      page.locator('.master-strength > span[data-filled="true"]'),
    ).toHaveCount(3);
    await page.screenshot({
      path: "test-results/master-password-segments.png",
      animations: "disabled",
    });
    await page.reload();
    await createVault(page);
    const items = [
      itemSchema.parse({
        id: crypto.randomUUID(),
        type: "login",
        title: "Review fixture",
        password: "password",
        urls: ["http://example.invalid"],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    ];
    expect((await rpc(page, { action: "save", item: items[0]! })).ok).toBe(
      true,
    );
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page.getByRole("button", { name: "Security", exact: true }).click();
    const issues = auditItems(items);
    for (const severity of ["high", "medium", "info"])
      await expect(
        page.locator(`.security-metric[data-severity="${severity}"] strong`),
      ).toHaveText(
        String(issues.filter((issue) => issue.severity === severity).length),
      );
    await page.screenshot({
      path: "test-results/security-redesign.png",
      animations: "disabled",
    });
    await page.locator(".issue").first().click();
    await expect(
      page.getByRole("heading", { name: "Review fixture", exact: true }),
    ).toBeVisible();
  } finally {
    await app.close();
  }
});
