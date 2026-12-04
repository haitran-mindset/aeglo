import { test, expect, type Page } from "@playwright/test";
import {
  launchExtension,
  createVault,
  rpc,
  chooseSelect,
  snapshot,
} from "./helpers";
import { itemSchema, type AutofillMapping } from "../../core/schema";
let app: Awaited<ReturnType<typeof launchExtension>>, site: Page;
const origin = "https://login.aeglo.test",
  username = "synthetic-mapped-user",
  password = "synthetic-mapped-password-42!";
const mapping: AutofillMapping = {
  origin,
  username: { by: "id", value: "identity" },
  password: { by: "name", value: "Secret" },
};
const normal =
  '<form onsubmit="event.preventDefault();document.body.dataset.submitted=\'yes\'"><label>Account<input name="Identity" id="identity"></label><label>Secret<input type="password" name="Secret"></label><button>Sign in</button></form>';
test.beforeEach(async () => {
  app = await launchExtension();
  await createVault(app.page);
  await app.context.route(/^https:\/\/(login|evil)\.aeglo\.test\//, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html>" + normal,
    }),
  );
  site = await app.context.newPage();
  await site.goto(origin + "/login");
  await site.bringToFront();
});
test.afterEach(async () => {
  await app?.close();
});
async function stored(value: AutofillMapping = mapping) {
  const item = itemSchema.parse({
    id: crypto.randomUUID(),
    type: "login",
    title: "Manual mapping",
    username,
    password,
    urls: [origin],
    autofillMappings: [value],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  expect((await rpc(app.page, { action: "save", item })).ok).toBe(true);
  return item;
}
async function tab() {
  await site.bringToFront();
  const response = await rpc<{ id: number; origin: string }>(app.page, {
    action: "current-tab",
  });
  if (!response.ok) throw new Error(response.error);
  return response.value;
}

test("editor saves literal Identity mapping; preview highlights without changing values; fill and reopen preserve it", async () => {
  const { page } = app;
  await page.setViewportSize({ width: 400, height: 600 });
  await page.goto(app.root + "/popup.html");
  await page.getByRole("button", { name: "Add new item", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title", { exact: true }).fill("Identity login");
  await dialog.getByLabel("Username or email", { exact: true }).fill(username);
  await dialog.getByLabel("Password", { exact: true }).fill(password);
  await dialog
    .getByLabel("Website URL", { exact: true })
    .fill(origin + "/login");
  await dialog.getByRole("button", { name: /^Advanced autofill/ }).click();
  await dialog
    .getByRole("button", { name: "Add mapping", exact: true })
    .click();
  await dialog
    .getByLabel("Mapping 1 username value", { exact: true })
    .fill("identity");
  await chooseSelect(
    dialog.getByLabel("Mapping 1 password attribute", { exact: true }),
    "name",
  );
  await dialog
    .getByLabel("Mapping 1 password value", { exact: true })
    .fill("Secret");
  await site.evaluate(() => {
    document.body.dataset.inputs = "0";
    document.addEventListener("input", () => {
      document.body.dataset.inputs = String(
        Number(document.body.dataset.inputs) + 1,
      );
    });
  });
  await dialog
    .getByRole("button", { name: "Test mapping", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toContainText(
    "2 mapped inputs highlighted",
  );
  await expect(site.getByLabel("Account", { exact: true })).toHaveValue("");
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue("");
  await expect(site.locator("body")).toHaveAttribute("data-inputs", "0");
  expect(
    await site
      .getByLabel("Account", { exact: true })
      .evaluate((el) =>
        el
          .getAnimations()
          .some((animation) => animation.id === "aeglo-mapping-preview"),
      ),
  ).toBe(true);
  await expect
    .poll(() =>
      site
        .getByLabel("Account", { exact: true })
        .evaluate(
          (el) =>
            el
              .getAnimations()
              .filter((animation) => animation.id === "aeglo-mapping-preview")
              .length,
        ),
    )
    .toBe(0);
  await page.screenshot({
    path: "test-results/advanced-autofill-mapping.png",
    animations: "disabled",
  });
  await dialog.getByRole("button", { name: "Save item", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect((await snapshot(page)).data?.items[0]?.autofillMappings).toEqual([
    mapping,
  ]);
  await page
    .getByRole("button", { name: "Fill on current website", exact: true })
    .click();
  await expect(site.getByLabel("Account", { exact: true })).toHaveValue(
    username,
  );
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue(
    password,
  );
  await expect(site.locator("body")).not.toHaveAttribute(
    "data-submitted",
    "yes",
  );
  await page.reload();
  await page.locator(".item-select").click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(
    page.getByLabel("Mapping 1 username value", { exact: true }),
  ).toHaveValue("identity");
  await expect(
    page.getByLabel("Mapping 1 password value", { exact: true }),
  ).toHaveValue("Secret");
});

test("invalid mappings refuse before touching any field, including selector-looking values", async () => {
  const item = await stored();
  const current = await tab();
  const cases = [
    '<form><input id="identity"><input id="identity"><input type="password" name="Secret"></form>',
    '<form><input id="identity" style="display:none"><input type="password" name="Secret"></form>',
    '<form><input id="identity" readonly><input type="password" name="Secret"></form>',
    '<form><input id="identity"><input name="Secret"></form>',
    '<form><input id="identity"><input type="password" autocomplete="new-password" name="Secret"></form>',
    '<form><input id="identity"></form><form><input type="password" name="Secret"></form>',
  ];
  for (const html of cases) {
    await site.setContent(html);
    const response = await rpc(app.page, {
      action: "fill",
      id: item.id,
      tabId: current.id,
      origin,
    });
    expect(response.ok).toBe(false);
    expect(
      await site
        .locator("input")
        .evaluateAll((elements) =>
          elements.every((el) => (el as HTMLInputElement).value === ""),
        ),
    ).toBe(true);
    const preview = await rpc(app.page, {
      action: "preview-mapping",
      tabId: current.id,
      mapping,
    });
    expect(preview.ok).toBe(false);
  }
  await site.setContent(normal);
  const literal = {
    ...mapping,
    username: { by: "id" as const, value: 'identity"],input' },
  };
  const preview = await rpc(app.page, {
    action: "preview-mapping",
    tabId: current.id,
    mapping: literal,
  });
  expect(preview.ok).toBe(false);
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue("");
});

test("username-only mapping can use automatic password detection but a stale mapping never falls back", async () => {
  const partial = {
      origin,
      username: { by: "id" as const, value: "identity" },
    },
    item = await stored(partial),
    current = await tab();
  expect(
    (
      await rpc(app.page, {
        action: "fill",
        id: item.id,
        tabId: current.id,
        origin,
      })
    ).ok,
  ).toBe(true);
  await expect(site.getByLabel("Account", { exact: true })).toHaveValue(
    username,
  );
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue(
    password,
  );
  await site.getByLabel("Account", { exact: true }).fill("");
  await site.getByLabel("Secret", { exact: true }).fill("");
  await site.getByLabel("Account", { exact: true }).evaluate((el) => {
    el.id = "renamed";
  });
  const failed = await rpc(app.page, {
    action: "fill",
    id: item.id,
    tabId: current.id,
    origin,
  });
  expect(failed.ok).toBe(false);
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue("");
  await site.goto("https://evil.aeglo.test/login");
  const foreign = await tab();
  expect(
    (
      await rpc(app.page, {
        action: "fill",
        id: item.id,
        tabId: foreign.id,
        origin: foreign.origin,
      })
    ).ok,
  ).toBe(false);
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue("");
});

test("manual mapping fails closed if the bounded DOM scan cannot establish uniqueness", async () => {
  const item = await stored(),
    current = await tab();
  await site.evaluate(() => {
    for (let i = 0; i < 2001; i++)
      document.body.append(document.createElement("input"));
  });
  const result = await rpc(app.page, {
    action: "fill",
    id: item.id,
    tabId: current.id,
    origin,
  });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error).toContain("too complex");
  await expect(site.getByLabel("Secret", { exact: true })).toHaveValue("");
});
