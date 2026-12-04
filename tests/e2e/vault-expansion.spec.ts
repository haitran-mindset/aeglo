import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  openSettings,
  chooseSelect,
  rpc,
  snapshot,
  master,
} from "./helpers";
import { itemSchema } from "../../core/schema";

test("developer templates, project/environment filtering and password-gated reveal/copy/edit", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.getByRole("button", { name: "New item", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await chooseSelect(
      dialog.getByLabel("Item type", { exact: true }),
      "developer",
    );
    await dialog
      .getByLabel("Title", { exact: true })
      .fill("Project production token");
    await chooseSelect(
      dialog.getByLabel("Secret type", { exact: true }),
      "access-token",
    );
    await dialog
      .getByLabel("Project", { exact: true })
      .fill("Synthetic project");
    await chooseSelect(
      dialog.getByLabel("Environment", { exact: true }),
      "Production",
    );
    await dialog
      .getByLabel("Access token", { exact: true })
      .fill("synthetic-protected-token");
    await dialog.getByLabel("Expires on", { exact: true }).fill("2020-01-01");
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Verify to access this secret" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Copy Access token", exact: true }),
    ).toHaveCount(0);
    await page.getByLabel("Master password", { exact: true }).fill(master);
    await page
      .getByRole("button", { name: "Verify access", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Project production token",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Show Access token", exact: true })
      .click();
    await expect(page.locator(".detail-fields")).toContainText(
      "synthetic-protected-token",
    );
    await page
      .getByRole("button", { name: "Copy Access token", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Copy Access token", exact: true }),
    ).toHaveAttribute("data-copied", "true");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(
      page
        .getByRole("dialog")
        .getByRole("heading", { name: "Verify developer access" }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Close dialog" })
      .click();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.setViewportSize({ width: 400, height: 700 });
    await page.goto(app.root + "/popup.html");
    await expect(
      page
        .getByRole("group", { name: "Item shortcuts" })
        .getByRole("button", { name: "Developer Vault", exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Filter and sort items", exact: true })
      .click();
    await chooseSelect(page.getByLabel("View", { exact: true }), "developer");
    await chooseSelect(
      page.getByLabel("Filter by project"),
      "Synthetic project",
    );
    await chooseSelect(page.getByLabel("Filter by environment"), "Production");
    await expect(page.locator(".item-list")).toContainText("Expired");
    await page.screenshot({
      path: "test-results/developer-vault.png",
      animations: "disabled",
    });
    await expect(page.locator(".vault-banner")).not.toBeVisible();
    await page
      .getByRole("button", {
        name: "Copy secret for Project production token",
        exact: true,
      })
      .click();
    const copyDialog = page.getByRole("dialog");
    await copyDialog
      .getByLabel("Master password", { exact: true })
      .fill(master);
    await copyDialog
      .getByRole("button", { name: "Verify access", exact: true })
      .click();
    await copyDialog
      .getByRole("button", { name: "Copy Access token", exact: true })
      .click();
    await expect(
      copyDialog.getByRole("button", {
        name: "Copy Access token",
        exact: true,
      }),
    ).toHaveAttribute("data-copied", "true");
    await copyDialog
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Add developer secret", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByLabel("Item type", { exact: true }),
    ).toContainText("Developer secret");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
    const state = await snapshot(page);
    expect(
      state.data!.activity!.some(
        (event) => event.kind === "verification-succeeded",
      ),
    ).toBe(true);
  } finally {
    await app.close();
  }
});

test("integrity check, encrypted local activity, descriptive settings and sidepanel entrypoint", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.getByRole("button", { name: "Security", exact: true }).click();
    await page
      .getByRole("button", { name: "Check integrity", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Authenticated 0 items",
    );
    await page.getByText(/^View activity/).click();
    await expect(page.locator(".activity-history")).toContainText(
      "Vault integrity checked",
    );
    await page.screenshot({
      path: "test-results/security-integrity-activity.png",
      animations: "disabled",
    });
    await openSettings(page);
    await expect(
      page.getByRole("heading", { name: "Data & Backup", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Back up now", exact: true })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/data-backup-reference.png",
      animations: "disabled",
    });
    const panel = await app.context.newPage();
    await panel.goto(app.root + "/sidepanel.html");
    await panel.setViewportSize({ width: 360, height: 800 });
    await expect(
      panel.getByText("Vault unlocked", { exact: true }),
    ).toBeVisible();
    expect(
      await panel
        .locator(".compact")
        .evaluate((el) => el.getBoundingClientRect().width),
    ).toBe(360);
    await panel.screenshot({
      path: "test-results/browser-sidepanel.png",
      animations: "disabled",
    });
    await panel.close();
  } finally {
    await app.close();
  }
});

test("inline menu exposes titles only and keyboard fills the focused form without submit", async () => {
  const app = await launchExtension();
  try {
    const { page, context } = app;
    await createVault(page);
    const origin = "https://login.aeglo.test";
    for (const [title, username] of [
      ["First account", "private-first"],
      ["Second account", "private-second"],
    ]) {
      expect(
        (
          await rpc(page, {
            action: "save",
            item: itemSchema.parse({
              id: crypto.randomUUID(),
              type: "login",
              title,
              username,
              password: "synthetic-inline-password",
              urls: [origin],
              createdAt: 1,
              updatedAt: 1,
            }),
          })
        ).ok,
      ).toBe(true);
    }
    expect((await rpc(page, { action: "enable-site", origin })).ok).toBe(true);
    await context.route(origin + "/login", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><style>form{margin:40px}input{display:block;height:35px;width:300px;margin:12px}</style><form onsubmit="event.preventDefault();document.body.dataset.submitted=\'yes\'"><label>Username<input autocomplete="username"></label><label>Password<input type="password" autocomplete="current-password"></label><button>Sign in</button></form>',
      }),
    );
    const site = await context.newPage();
    await site.emulateMedia({ colorScheme: "dark" });
    await site.goto(origin + "/login");
    await site.bringToFront();
    await site.getByLabel("Password", { exact: true }).focus();
    await site.keyboard.press("Alt+ArrowDown");
    await expect
      .poll(() =>
        site.frames().some((frame) => frame.url().includes("/inline.html")),
      )
      .toBe(true);
    const menu = site
      .frames()
      .find((frame) => frame.url().includes("/inline.html"))!;
    await expect(menu.getByRole("option")).toHaveCount(2);
    expect(
      await menu
        .locator(".account-icon")
        .first()
        .evaluate((el) => el.getBoundingClientRect().width),
    ).toBeGreaterThanOrEqual(40);
    await expect(menu.locator(".account-icon svg")).toHaveCount(2);
    expect(
      await menu
        .locator("body")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(menu.locator("body")).not.toContainText("private-first");
    expect(
      await site.evaluate(() =>
        document.body.innerText.includes("First account"),
      ),
    ).toBe(false);
    await menu.getByRole("option").first().focus();
    await site.keyboard.press("ArrowDown");
    await expect(menu.getByRole("option").nth(1)).toBeFocused();
    await site.screenshot({
      path: "test-results/inline-autofill-menu.png",
      animations: "disabled",
    });
    await site.keyboard.press("Enter");
    await expect(site.getByLabel("Username", { exact: true })).toHaveValue(
      "private-second",
    );
    await expect(site.getByLabel("Password", { exact: true })).toHaveValue(
      "synthetic-inline-password",
    );
    expect(
      await site.locator("body").getAttribute("data-submitted"),
    ).toBeNull();
    await site.getByLabel("Password", { exact: true }).focus();
    await site.keyboard.press("Alt+ArrowDown");
    await expect
      .poll(() =>
        site.frames().some((frame) => frame.url().includes("/inline.html")),
      )
      .toBe(true);
    const reopened = site
      .frames()
      .find((frame) => frame.url().includes("/inline.html"))!;
    await expect(reopened.getByRole("option")).toHaveCount(2);
    await site.keyboard.press("Escape");
    await expect
      .poll(() =>
        site.frames().some((frame) => frame.url().includes("/inline.html")),
      )
      .toBe(false);
  } finally {
    await app.close();
  }
});

test("inline menu refuses an obscured host and clears accounts after vault lock", async () => {
  const app = await launchExtension();
  try {
    const { page, context } = app;
    await createVault(page);
    const origin = "https://login.aeglo.test";
    expect(
      (
        await rpc(page, {
          action: "save",
          item: itemSchema.parse({
            id: crypto.randomUUID(),
            type: "login",
            title: "Protected inline",
            username: "private-user",
            password: "private-password",
            urls: [origin],
            createdAt: 1,
            updatedAt: 1,
          }),
        })
      ).ok,
    ).toBe(true);
    expect((await rpc(page, { action: "enable-site", origin })).ok).toBe(true);
    await context.route(origin + "/login", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><style>input{display:block;width:300px;height:35px;margin:30px}</style><form><label>Username<input autocomplete="username"></label><label>Password<input type="password" autocomplete="current-password"></label></form>',
      }),
    );
    const site = await context.newPage();
    await site.goto(origin + "/login");
    await site.bringToFront();
    await site.getByLabel("Password", { exact: true }).focus();
    await site.keyboard.press("Alt+ArrowDown");
    await expect
      .poll(() =>
        site.frames().some((frame) => frame.url().includes("/inline.html")),
      )
      .toBe(true);
    const menu = site
      .frames()
      .find((frame) => frame.url().includes("/inline.html"))!;
    await expect(menu.getByRole("option")).toHaveCount(1);
    await menu.getByRole("option").focus();
    await site.evaluate(() => {
      const host = Array.from(document.documentElement.children).find(
        (element) => (element as HTMLElement).style.zIndex === "2147483647",
      ) as HTMLElement;
      host.style.opacity = "0";
    });
    await site.keyboard.press("Enter");
    await expect(menu.getByRole("alert")).toContainText("not visible");
    await expect(site.getByLabel("Password", { exact: true })).toHaveValue("");
    await site.evaluate(() => {
      const host = Array.from(document.documentElement.children).find(
        (element) => (element as HTMLElement).style.zIndex === "2147483647",
      ) as HTMLElement;
      host.style.opacity = "1";
    });
    expect((await rpc(page, { action: "lock" })).ok).toBe(true);
    await expect(menu.getByRole("option")).toHaveCount(0);
    await expect(menu.locator(".content")).toContainText("expired");
    await expect(site.getByLabel("Username", { exact: true })).toHaveValue("");
  } finally {
    await app.close();
  }
});

test("all six developer templates persist multiline secrets and reject malformed JSON", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    const cases = [
      { kind: "api-key", field: "API key", value: "synthetic-api-key" },
      {
        kind: "access-token",
        field: "Access token",
        value: "synthetic-access-token",
      },
      {
        kind: "database",
        field: "Connection string",
        value: "postgresql://synthetic:password@localhost/test",
      },
      {
        kind: "environment",
        field: "Environment variables",
        value: "API_KEY=synthetic\nDEBUG=false",
      },
      {
        kind: "json",
        field: "JSON secrets",
        value: '{"token":"synthetic","nested":{"enabled":true}}',
      },
      {
        kind: "recovery",
        field: "Recovery codes",
        value: "synthetic-code-1\nsynthetic-code-2",
      },
    ];
    for (const entry of cases) {
      await page.getByRole("button", { name: "New item", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await chooseSelect(
        dialog.getByLabel("Item type", { exact: true }),
        "developer",
      );
      await dialog
        .getByLabel("Title", { exact: true })
        .fill("Template " + entry.kind);
      await chooseSelect(
        dialog.getByLabel("Secret type", { exact: true }),
        entry.kind,
      );
      if (entry.kind === "json") {
        await dialog
          .getByLabel(entry.field, { exact: true })
          .fill("invalid JSON");
        await dialog
          .getByRole("button", { name: "Save item", exact: true })
          .click();
        await expect(dialog.getByRole("alert")).toContainText("valid JSON");
      }
      await dialog.getByLabel(entry.field, { exact: true }).fill(entry.value);
      await dialog
        .getByRole("button", { name: "Save item", exact: true })
        .click();
      await expect(dialog).toHaveCount(0);
      await expect(
        page.getByRole("heading", { name: "Verify to access this secret" }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "New item", exact: true })
        .scrollIntoViewIfNeeded();
    }
    const items = (await snapshot(page)).data!.items;
    for (const entry of cases)
      expect(
        items
          .find((item) => item.title === "Template " + entry.kind)
          ?.fields.find((field) => field.name === entry.field),
      ).toMatchObject({ value: entry.value, kind: "secret" });
  } finally {
    await app.close();
  }
});
