import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  rpc,
  snapshot,
  chooseSelect,
} from "./helpers";

test("welcome fits popup and narrow sidepanel without horizontal overflow", async () => {
  const app = await launchExtension();
  try {
    for (const [file, width] of [
      ["popup.html", 400],
      ["sidepanel.html", 320],
    ] as const) {
      await app.page.setViewportSize({ width, height: 600 });
      await app.page.goto(app.root + "/" + file);
      await expect(
        app.page.getByRole("heading", { name: "Privacy is golden." }),
      ).toBeVisible();
      const sizes = await app.page.evaluate(() => {
        const app = document.querySelector(".app")!;
        return {
          body: document.documentElement.scrollWidth,
          viewport: innerWidth,
          scroll: app.scrollWidth,
          client: app.clientWidth,
        };
      });
      expect(sizes.body).toBeLessThanOrEqual(sizes.viewport);
      expect(sizes.scroll).toBeLessThanOrEqual(sizes.client);
      await app.page.screenshot({ path: `test-results/welcome-${width}.png` });
    }
  } finally {
    await app.close();
  }
});

test("inline field matching and removed login fields persist and fill only enabled fields", async () => {
  const app = await launchExtension();
  try {
    const { page, context } = app;
    await createVault(page);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page
      .getByRole("button", { name: "Add new item", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title", { exact: true }).fill("Password only");
    await dialog
      .getByLabel("Website URL", { exact: true })
      .fill("https://login.aeglo.test");
    await expect(dialog.getByLabel("password input match")).toContainText(
      "Auto",
    );
    await dialog
      .getByLabel("Password", { exact: true })
      .fill("synthetic-password-only");
    await dialog.getByRole("button", { name: "Remove username field" }).click();
    await dialog
      .getByRole("button", { name: "Add username", exact: true })
      .click();
    await expect(
      dialog.getByLabel("Username or email", { exact: true }),
    ).toHaveValue("");
    await expect(dialog.getByLabel("username input match")).toContainText(
      "Auto",
    );
    await dialog.getByRole("button", { name: "Remove username field" }).click();
    await expect(
      dialog.getByLabel("Username or email", { exact: true }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "Add username", exact: true }),
    ).toBeVisible();
    await chooseSelect(dialog.getByLabel("password input match"), "name");
    await dialog.getByLabel("password exact name").fill("Secret");
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page.screenshot({ path: "test-results/inline-field-editor.png" });
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    const data = await snapshot(page);
    const item = data.data!.items.find(
      (item) => item.title === "Password only",
    )!;
    expect(item.disabledLoginFields).toEqual(["username"]);
    expect(item.autofillMappings?.[0]?.password).toEqual({
      by: "name",
      value: "Secret",
    });
    await context.route("https://login.aeglo.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<form onsubmit="event.preventDefault();document.body.dataset.submitted=1"><label>User<input autocomplete="username" value="keep-user"></label><label>Secret<input type="password" name="Secret" value="keep-pass"></label><button>Submit</button></form>',
      }),
    );
    const site = await context.newPage();
    await site.goto("https://login.aeglo.test/login");
    await site.bringToFront();
    const tab = await rpc<{ id: number; origin: string }>(page, {
      action: "current-tab",
    });
    if (!tab.ok) throw new Error(tab.error);
    const filled = await rpc(page, {
      action: "fill",
      id: item.id,
      tabId: tab.value.id,
      kind: "login",
      origin: tab.value.origin,
    });
    expect(filled.ok).toBe(true);
    await expect(site.getByLabel("User", { exact: true })).toHaveValue(
      "keep-user",
    );
    await expect(site.getByLabel("Secret", { exact: true })).toHaveValue(
      item.password,
    );
    expect(
      await site.locator("body").getAttribute("data-submitted"),
    ).toBeNull();
    expect(
      (await rpc(page, { action: "enable-site", origin: tab.value.origin })).ok,
    ).toBe(true);
    await site.reload();
    await site.getByLabel("Secret", { exact: true }).focus();
    await site.keyboard.press("Alt+ArrowDown");
    await expect
      .poll(() =>
        site.frames().some((frame) => frame.url().includes("/inline.html")),
      )
      .toBe(true);
    const menu = site
      .frames()
      .find((frame) => frame.url().includes("/inline.html"))!;
    await menu.getByRole("option").click();
    await expect(site.getByLabel("User", { exact: true })).toHaveValue(
      "keep-user",
    );
    await expect(site.getByLabel("Secret", { exact: true })).toHaveValue(
      item.password,
    );
    // Reverse the enabled field, ensuring an existing password is never cleared.
    expect(
      (
        await rpc(page, {
          action: "save",
          item: {
            ...item,
            username: "synthetic-user-only",
            password: "",
            disabledLoginFields: ["password"],
            autofillMappings: [],
          },
        })
      ).ok,
    ).toBe(true);
    expect(
      (
        await rpc(page, {
          action: "fill",
          id: item.id,
          tabId: tab.value.id,
          kind: "login",
          origin: tab.value.origin,
        })
      ).ok,
    ).toBe(true);
    await expect(site.getByLabel("User", { exact: true })).toHaveValue(
      "synthetic-user-only",
    );
    await expect(site.getByLabel("Secret", { exact: true })).toHaveValue(
      item.password,
    );
    // Ambiguous password fields must not block an explicitly username-only item.
    await site.setContent(
      '<form><label>User<input autocomplete="username" value="keep"></label><input type="password" value="first"><input type="password" value="second"></form>',
    );
    expect(
      (
        await rpc(page, {
          action: "fill",
          id: item.id,
          tabId: tab.value.id,
          kind: "login",
          origin: tab.value.origin,
        })
      ).ok,
    ).toBe(true);
    await expect(site.getByLabel("User", { exact: true })).toHaveValue(
      "synthetic-user-only",
    );
    expect(
      await site
        .locator('input[type="password"]')
        .evaluateAll((elements) =>
          elements.map((el) => (el as HTMLInputElement).value),
        ),
    ).toEqual(["first", "second"]);
  } finally {
    await app.close();
  }
});

test("field targets remain scoped to each website and removed URLs expose removable rules", async () => {
  const app = await launchExtension();
  try {
    const { page } = app;
    await createVault(page);
    await page.goto(app.root + "/popup.html");
    await page
      .getByRole("button", { name: "Add new item", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title", { exact: true }).fill("Multiple sites");
    await dialog
      .getByLabel("Website URL", { exact: true })
      .fill("https://first.aeglo.test");
    await chooseSelect(dialog.getByLabel("username input match"), "id");
    await dialog.getByLabel("username exact id").fill("first-identity");
    await dialog.getByRole("button", { name: "Add another website" }).click();
    await dialog
      .getByLabel("Website URL 2", { exact: true })
      .fill("https://second.aeglo.test");
    await chooseSelect(
      dialog.getByLabel("username target website"),
      "https://second.aeglo.test",
    );
    await expect(dialog.getByLabel("username input match")).toContainText(
      "Auto",
    );
    await chooseSelect(dialog.getByLabel("username input match"), "name");
    await dialog.getByLabel("username exact name").fill("IdentityB");
    await chooseSelect(
      dialog.getByLabel("username target website"),
      "https://first.aeglo.test",
    );
    await expect(dialog.getByLabel("username exact id")).toHaveValue(
      "first-identity",
    );
    await dialog.getByRole("button", { name: "Remove website 2" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "This website was removed",
    );
    await dialog.getByRole("button", { name: "Remove matching rules" }).click();
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    const saved = (await snapshot(page)).data!.items[0]!;
    expect(saved.autofillMappings).toEqual([
      {
        origin: "https://first.aeglo.test",
        username: { by: "id", value: "first-identity" },
      },
    ]);
  } finally {
    await app.close();
  }
});

test("matching controls preserve full-width inputs and custom fields fill exact targets atomically", async () => {
  const app = await launchExtension();
  try {
    const { page, context } = app;
    await createVault(page);
    await page.setViewportSize({ width: 400, height: 600 });
    await page.goto(app.root + "/popup.html");
    await page
      .getByRole("button", { name: "Add new item", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Title", { exact: true }).fill("Custom matching");
    await expect(
      dialog.getByText("Add an HTTPS website to use Name or ID matching.", {
        exact: true,
      }),
    ).toHaveCount(1);
    await expect(
      dialog.getByText("Add an HTTPS website to choose Name or ID.", {
        exact: true,
      }),
    ).toHaveCount(0);
    const sizes = await dialog
      .getByLabel("Username or email", { exact: true })
      .evaluate((el) => ({
        input: el.getBoundingClientRect().width,
        parent: el.closest(".login-field")!.getBoundingClientRect().width,
      }));
    expect(sizes.input).toBeGreaterThanOrEqual(sizes.parent - 2);
    await dialog
      .getByLabel("Website URL", { exact: true })
      .fill("https://login.aeglo.test");
    await dialog
      .getByLabel("Username or email", { exact: true })
      .fill("synthetic-user");
    await dialog
      .getByLabel("Password", { exact: true })
      .fill("synthetic-password");
    await dialog.getByRole("button", { name: /^Custom fields/ }).click();
    await dialog
      .getByRole("button", { name: "Add field", exact: true })
      .click();
    await dialog.getByLabel("Field 1 name", { exact: true }).fill("Tenant");
    await dialog
      .getByLabel("Tenant value", { exact: true })
      .fill("synthetic-tenant");
    await expect(dialog.getByLabel("Field 1 input match")).toContainText(
      "Auto",
    );
    await chooseSelect(dialog.getByLabel("Field 1 input match"), "id");
    await dialog.getByLabel("Field 1 exact id").fill("tenant-id");
    await dialog.getByLabel("Field 1 exact id").scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/compact-custom-field-matching.png",
    });
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    const item = (await snapshot(page)).data!.items[0]!;
    expect(item.fields[0]?.autofillMappings).toEqual([
      { origin: "https://login.aeglo.test", by: "id", value: "tenant-id" },
    ]);
    await context.route("https://login.aeglo.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<form><label>User<input autocomplete="username"></label><label>Password<input type="password"></label><label>Tenant<input type="password" id="tenant-id"></label></form>',
      }),
    );
    const site = await context.newPage();
    await site.goto("https://login.aeglo.test/login");
    await site.bringToFront();
    const tab = await rpc<{ id: number; origin: string }>(page, {
      action: "current-tab",
    });
    if (!tab.ok) throw new Error(tab.error);
    const fill = () =>
      rpc(page, {
        action: "fill",
        id: item.id,
        tabId: tab.value.id,
        origin: tab.value.origin,
      });
    expect((await fill()).ok).toBe(true);
    await expect(site.getByLabel("Tenant", { exact: true })).toHaveValue(
      "synthetic-tenant",
    );
    await expect(site.getByLabel("User", { exact: true })).toHaveValue(
      "synthetic-user",
    );
    await site.setContent(
      '<form><input autocomplete="username" value="keep-user"><input type="password" value="keep-pass"><input id="tenant-id"><input id="tenant-id"></form>',
    );
    expect((await fill()).ok).toBe(false);
    await expect(site.locator('input[autocomplete="username"]')).toHaveValue(
      "keep-user",
    );
    await expect(site.locator('input[type="password"]')).toHaveValue(
      "keep-pass",
    );
    // Auto uses the field's exact name; it does not reuse a stale manual selector.
    expect(
      (
        await rpc(page, {
          action: "save",
          item: {
            ...item,
            fields: item.fields.map((field) => ({
              ...field,
              autofillMappings: [],
            })),
          },
        })
      ).ok,
    ).toBe(true);
    await site.setContent(
      '<form><input autocomplete="username"><input type="password"><label>Tenant<input name="Tenant"></label></form>',
    );
    expect((await fill()).ok).toBe(true);
    await expect(site.getByLabel("Tenant", { exact: true })).toHaveValue(
      "synthetic-tenant",
    );
  } finally {
    await app.close();
  }
});

test("card expiration month and confirmed custom-item autofill remain available", async () => {
  const app = await launchExtension();
  try {
    const { page, context } = app;
    await createVault(page);
    const origin = "https://login.aeglo.test";
    const { itemSchema } = await import("../../core/schema");
    const card = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "card",
      title: "Synthetic card",
      fields: [
        { name: "Expiration month (YYYY-MM)", value: "2030-12", kind: "text" },
      ],
      createdAt: 1,
      updatedAt: 1,
    });
    expect((await rpc(page, { action: "save", item: card })).ok).toBe(true);
    await context.route(origin + "/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<form><label>Expiry<input type="month" autocomplete="cc-exp"></label><label>Tenant<input name="tenant-key"></label></form>',
      }),
    );
    const site = await context.newPage();
    await site.goto(origin + "/login");
    await site.bringToFront();
    const tab = await rpc<{ id: number; origin: string }>(page, {
      action: "current-tab",
    });
    if (!tab.ok) throw new Error(tab.error);
    expect(
      (
        await rpc(page, {
          action: "fill",
          id: card.id,
          tabId: tab.value.id,
          origin,
          kind: "personal",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await rpc(page, {
          action: "fill",
          id: card.id,
          tabId: tab.value.id,
          origin,
          kind: "personal",
          confirmed: true,
        })
      ).ok,
    ).toBe(true);
    await expect(site.getByLabel("Expiry")).toHaveValue("2030-12");
    const custom = itemSchema.parse({
      id: crypto.randomUUID(),
      type: "custom",
      title: "Synthetic custom",
      urls: [origin],
      fields: [
        {
          name: "Tenant",
          value: "synthetic-custom",
          kind: "text",
          autofillMappings: [{ origin, by: "name", value: "tenant-key" }],
        },
      ],
      createdAt: 1,
      updatedAt: 1,
    });
    expect((await rpc(page, { action: "save", item: custom })).ok).toBe(true);
    expect(
      (
        await rpc(page, {
          action: "fill",
          id: custom.id,
          tabId: tab.value.id,
          origin,
          kind: "personal",
          confirmed: true,
        })
      ).ok,
    ).toBe(true);
    await expect(site.getByLabel("Tenant")).toHaveValue("synthetic-custom");
  } finally {
    await app.close();
  }
});
