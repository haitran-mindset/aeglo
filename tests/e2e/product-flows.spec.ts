import { chooseSelect } from "./helpers";
import { test, expect } from "@playwright/test";
import {
  launchExtension,
  createVault,
  master,
  rpc,
  snapshot,
  unlock,
  openSettings,
  backupViaUi,
} from "./helpers";
import { itemTypes, itemSchema } from "../../core/schema";
let app: Awaited<ReturnType<typeof launchExtension>>;
test.beforeEach(async () => {
  app = await launchExtension();
  test.info().annotations.push({
    type: "browser-version",
    description: app.browserVersion,
  });
  await createVault(app.page);
});
test.afterEach(async () => {
  await app?.close();
});

test("all eight editor categories persist custom fields, tags and folders; dialogs support keyboard search", async () => {
  const { page } = app;
  for (const type of itemTypes) {
    await page.getByRole("button", { name: "New item", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await chooseSelect(dialog.getByLabel("Item type", { exact: true }), type);
    await dialog.getByLabel("Title", { exact: true }).fill(`Editor ${type}`);
    await dialog
      .getByRole("button", { name: "Organization", exact: false })
      .click();
    if (type === "login") {
      await dialog
        .getByRole("button", { name: "Create folder", exact: true })
        .click();
      await dialog.getByLabel("New folder name").fill("Editor folder");
      await dialog.getByRole("button", { name: "Done", exact: true }).click();
    } else
      await chooseSelect(
        dialog.getByLabel("Folder", { exact: true }),
        "Editor folder",
      );
    await dialog.getByLabel("Tags", { exact: true }).fill("test, offline");
    await dialog.getByLabel("Tags", { exact: true }).press("Enter");
    const customToggle = dialog.getByRole("button", { name: /^Custom fields/ });
    if ((await customToggle.getAttribute("aria-expanded")) === "false")
      await customToggle.click();
    await dialog
      .getByRole("button", { name: "Add field", exact: true })
      .click();
    const names = dialog.getByRole("textbox", { name: /Field \d+ name/ });
    const field = names.last();
    await field.fill("Synthetic custom");
    await dialog
      .getByLabel("Synthetic custom value", { exact: true })
      .fill("synthetic-field-value");
    if (type === "card") {
      await dialog.locator(".custom-field").first().scrollIntoViewIfNeeded();
      await page.screenshot({
        path: "test-results/create-card-fields.png",
        animations: "disabled",
      });
    }
    await dialog
      .getByRole("button", { name: "Save item", exact: true })
      .click();
    if (type === "developer") {
      await page.getByLabel("Master password", { exact: true }).fill(master);
      await page
        .getByRole("button", { name: "Verify access", exact: true })
        .click();
    }
    await expect(
      page.getByRole("heading", { name: `Editor ${type}`, exact: true }),
    ).toBeVisible();
  }
  const stored = await snapshot(page);
  expect(stored.data?.items.map((i) => i.type).sort()).toEqual(
    [...itemTypes].sort(),
  );
  expect(
    stored.data?.items.every(
      (i) =>
        i.folder === "Editor folder" &&
        i.tags.includes("offline") &&
        i.fields.some(
          (f) =>
            f.name === "Synthetic custom" &&
            f.value === "synthetic-field-value",
        ),
    ),
  ).toBe(true);
  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+k" : "Control+k",
  );
  await expect(
    page.getByRole("textbox", { name: "Search vault", exact: true }),
  ).toBeFocused();
  await page.getByRole("button", { name: "New item", exact: true }).click();
  await expect(page.getByLabel("Title", { exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("password change authenticates, relocks every view, and the new password preserves records", async () => {
  const { page, context, root } = app;
  expect(
    (
      await rpc(page, {
        action: "save",
        item: itemSchema.parse({
          id: crypto.randomUUID(),
          type: "note",
          title: "Survives password change",
          notes: "synthetic note",
          createdAt: 1,
          updatedAt: 1,
        }),
      })
    ).ok,
  ).toBe(true);
  const popup = await context.newPage();
  await popup.goto(root + "/popup.html");
  await openSettings(page);
  await page
    .getByRole("button", { name: "Change master password", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Current master password", { exact: true })
    .fill(master);
  await dialog
    .getByLabel("New master password", { exact: true })
    .fill("new-synthetic-master-42!");
  await dialog
    .getByLabel("Confirm new password", { exact: true })
    .fill("new-synthetic-master-42!");
  await dialog.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(
    popup.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
  await unlock(page, "new-synthetic-master-42!");
  expect((await snapshot(page)).data?.items[0]?.title).toBe(
    "Survives password change",
  );
  await popup.close();
});

test("CSV mapping, duplicate decisions, reauthenticated JSON/CSV export and invalid encoding", async () => {
  const { page } = app;
  await openSettings(page);
  await page
    .getByRole("button", { name: "Import passwords", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Select file").setInputFiles({
    name: "custom.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Label,Site,Account,Secret\nImported,https://example.invalid,synthetic,=synthetic-password",
    ),
  });
  await chooseSelect(dialog.getByLabel("title", { exact: true }), "Label");
  await chooseSelect(dialog.getByLabel("urls", { exact: true }), "Site");
  await chooseSelect(dialog.getByLabel("username", { exact: true }), "Account");
  await chooseSelect(dialog.getByLabel("password", { exact: true }), "Secret");
  await dialog
    .getByRole("button", { name: "Preview mapped items", exact: true })
    .click();
  await dialog.getByRole("checkbox").check();
  await dialog
    .getByRole("button", { name: "Import items", exact: true })
    .click();
  await expect(dialog.getByRole("status")).toHaveText("1 items imported.");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  for (const format of ["json", "csv"] as const) {
    await page
      .getByRole("button", { name: "Plaintext export", exact: true })
      .click();
    const exportDialog = page.getByRole("dialog");
    await exportDialog
      .getByLabel("Confirm master password", { exact: true })
      .fill(master);
    await chooseSelect(
      exportDialog.getByLabel("Format", { exact: true }),
      format,
    );
    await exportDialog.getByRole("checkbox").check();
    const downloaded = page.waitForEvent("download");
    await exportDialog
      .getByRole("button", { name: "Download", exact: true })
      .click();
    const file = await downloaded;
    expect(file.suggestedFilename()).toBe("aeglo-plaintext." + format);
    await exportDialog
      .getByRole("button", { name: "Close", exact: true })
      .click();
  }
  await page
    .getByRole("button", { name: "Import passwords", exact: true })
    .click();
  await page.getByLabel("Select file").setInputFiles({
    name: "invalid.csv",
    mimeType: "text/csv",
    buffer: Buffer.from([0xff, 0xfe, 0xff]),
  });
  await expect(page.getByRole("alert")).toContainText("UTF-8");
  await expect(
    page.getByRole("button", { name: "Import items", exact: true }),
  ).toBeDisabled();
});

test("encrypted restore previews and confirms merge, replace and new-vault modes", async () => {
  const { page } = app;
  const source = itemSchema.parse({
    id: crypto.randomUUID(),
    type: "note",
    title: "Backup source note",
    notes: "synthetic backup note",
    createdAt: 1,
    updatedAt: 1,
  });
  expect((await rpc(page, { action: "save", item: source })).ok).toBe(true);
  const raw = await backupViaUi(page);
  expect(
    (await rpc(page, { action: "bulk", ids: [source.id], operation: "trash" }))
      .ok,
  ).toBe(true);
  for (const mode of ["merge", "replace", "new"] as const) {
    await openSettings(page);
    await page
      .getByRole("button", { name: "Restore backup", exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Select file").setInputFiles({
      name: "synthetic.aeglo",
      mimeType: "application/json",
      buffer: Buffer.from(raw),
    });
    await chooseSelect(
      dialog.getByLabel("Restore destination", { exact: true }),
      mode,
    );
    await dialog
      .getByLabel("Backup master password", { exact: true })
      .fill(master);
    if (mode !== "new")
      await dialog
        .getByLabel("Current vault master password", { exact: true })
        .fill(master);
    await dialog
      .getByRole("button", { name: "Verify backup", exact: true })
      .click();
    await expect(
      dialog.getByText("1 authenticated items", { exact: true }),
    ).toBeVisible();
    await dialog.getByRole("checkbox").check();
    await dialog
      .getByRole("button", { name: "Restore vault", exact: true })
      .click();
    if (mode === "new") await expect(dialog).toHaveCount(0);
    else {
      await expect(dialog.getByRole("status")).toHaveText(
        "Backup restored successfully.",
      );
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
    }
    const data = (await snapshot(page)).data!;
    expect(
      data.items.filter(
        (i) => i.status === "active" && i.title === source.title,
      ),
    ).toHaveLength(1);
    if (mode === "replace") expect(data.items).toHaveLength(1);
  }
  expect((await snapshot(page)).vaults).toHaveLength(2);
});

test("independent vault selection, bulk move and authenticated deletion leave the other vault accessible", async () => {
  const { page } = app;
  const first = (await snapshot(page)).activeId!;
  for (const title of ["Bulk one", "Bulk two"])
    expect(
      (
        await rpc(page, {
          action: "save",
          item: itemSchema.parse({
            id: crypto.randomUUID(),
            type: "note",
            title,
            createdAt: 1,
            updatedAt: 1,
          }),
        })
      ).ok,
    ).toBe(true);
  await openSettings(page);
  await page
    .getByRole("button", { name: "Create another vault", exact: true })
    .click();
  await createVault(page, "Second vault", "second-synthetic-master-42!");
  const second = (await snapshot(page)).activeId!;
  const switchTo = async (id: string, password: string) => {
    await page.locator(".vault-switch").click();
    await page
      .getByRole("dialog")
      .getByRole("button")
      .filter({ hasText: id.slice(0, 8) })
      .click();
    await expect(page.getByLabel("Vault", { exact: true })).toContainText(
      id.slice(0, 8),
    );
    await unlock(page, password);
  };
  await switchTo(first, master);
  for (const title of ["Bulk one", "Bulk two"])
    await page
      .getByRole("checkbox", { name: "Select " + title, exact: true })
      .check();
  await page.getByRole("button", { name: "Move", exact: true }).click();
  const move = page.getByRole("dialog");
  await chooseSelect(move.getByLabel("Destination", { exact: true }), second);
  await move
    .getByLabel("Destination master password", { exact: true })
    .fill("second-synthetic-master-42!");
  await move
    .getByRole("button", { name: "Move selected items", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await snapshot(page)).data?.items).toHaveLength(0);
  await switchTo(second, "second-synthetic-master-42!");
  expect((await snapshot(page)).data?.items).toHaveLength(2);
  await openSettings(page);
  await page
    .getByRole("button", { name: "Delete this vault", exact: true })
    .click();
  const deleting = page.getByRole("dialog");
  await deleting
    .getByLabel("Current master password", { exact: true })
    .fill("second-synthetic-master-42!");
  await deleting.getByLabel("Type DELETE", { exact: true }).fill("DELETE");
  await deleting.getByRole("button", { name: "Confirm", exact: true }).click();
  await unlock(page, master);
  expect((await snapshot(page)).activeId).toBe(first);
});

test("default view/category, date format and system theme persist across lock and reopen", async () => {
  const { page } = app;
  await openSettings(page);
  await chooseSelect(
    page.getByLabel("Default category", { exact: true }),
    "note",
  );
  await expect
    .poll(async () => (await snapshot(page)).data?.preferences.defaultCategory)
    .toBe("note");
  await chooseSelect(page.getByLabel("Date format", { exact: true }), "iso");
  await expect
    .poll(async () => (await snapshot(page)).data?.preferences.dateFormat)
    .toBe("iso");
  await chooseSelect(
    page.getByLabel("Default view", { exact: true }),
    "generator",
  );
  await expect
    .poll(async () => (await snapshot(page)).data?.preferences.defaultView)
    .toBe("generator");
  await page.getByRole("button", { name: "System", exact: true }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Lock vault", exact: true }).click();
  await page.getByLabel("Master password", { exact: true }).fill(master);
  await page.getByRole("button", { name: "Unlock vault", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Password generator", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Password generator", exact: true }),
  ).toBeVisible();
});

test("browser restart keeps encrypted records and preferences but discards the unlocked session", async () => {
  const id = (await snapshot(app.page)).activeId!;
  expect(
    (
      await rpc(app.page, {
        action: "save",
        item: itemSchema.parse({
          id: crypto.randomUUID(),
          type: "note",
          title: "Survives browser restart",
          notes: "synthetic restart note",
          createdAt: 1,
          updatedAt: 1,
        }),
      })
    ).ok,
  ).toBe(true);
  await openSettings(app.page);
  await app.page.getByRole("button", { name: "Dark", exact: true }).click();
  const restarted = await app.restart();
  await expect(
    restarted.page.getByRole("button", { name: "Unlock vault", exact: true }),
  ).toBeVisible();
  await unlock(restarted.page);
  const stored = await snapshot(restarted.page);
  expect(stored.activeId).toBe(id);
  expect(stored.data?.items[0]?.title).toBe("Survives browser restart");
  expect(stored.data?.preferences.theme).toBe("dark");
});

test("large lists render at most 100 rows while search and bulk operations cover every result", async () => {
  const { page } = app;
  const items = Array.from({ length: 201 }, (_, index) =>
    itemSchema.parse({
      id: crypto.randomUUID(),
      type: "note",
      title: `Page record ${index.toString().padStart(3, "0")}`,
      notes: "synthetic only",
      createdAt: 1,
      updatedAt: 1,
    }),
  );
  expect(
    (await rpc(page, { action: "import", items, conflict: "keep" })).ok,
  ).toBe(true);
  await page.reload();
  await expect(page.locator(".item-row")).toHaveCount(100);
  await page
    .getByRole("button", { name: "Next items page", exact: true })
    .click();
  await expect(page.locator(".item-row")).toHaveCount(100);
  await page
    .getByRole("textbox", { name: "Search vault", exact: true })
    .fill("Page record 200");
  await expect(page.locator(".item-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await page.getByRole("button", { name: "Select all", exact: true }).click();
  await expect(page.getByText("201 selected", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Archive selected", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (await snapshot(page)).data?.items.filter(
          (i) => i.status === "archived",
        ).length,
    )
    .toBe(201);
});
