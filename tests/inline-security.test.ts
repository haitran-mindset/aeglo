import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  tab: vi.fn(),
  permission: vi.fn(),
  fill: vi.fn(),
  popup: vi.fn(),
}));
vi.mock("wxt/browser", () => ({
  browser: {
    runtime: {
      id: "aeglo",
      getURL: (path: string) => "chrome-extension://aeglo" + path,
    },
    tabs: { get: mocks.tab },
    permissions: { contains: mocks.permission },
    action: { openPopup: mocks.popup },
  },
}));
vi.mock("../core/browser-fill", () => ({ executeGuardedFill: mocks.fill }));
import { createInlineHandler } from "../core/inline-background";
import { VaultDatabase } from "../core/database";
import { VaultService } from "../core/vault-service";
import { itemSchema } from "../core/schema";
const origin = "https://example.invalid",
  url = origin + "/login";
let db: VaultDatabase,
  service: VaultService,
  handler: ReturnType<typeof createInlineHandler>,
  id: string;
type Sender = Parameters<ReturnType<typeof createInlineHandler>["handle"]>[1];
const top = () =>
  ({
    id: "aeglo",
    frameId: 0,
    documentId: "top-document",
    url,
    tab: { id: 7 },
  }) as Sender;
const frame = () =>
  ({
    id: "aeglo",
    frameId: 1,
    documentId: "frame-document",
    url: "chrome-extension://aeglo/inline.html",
    tab: { id: 7 },
  }) as Sender;
async function open() {
  const response = await handler.handle({ action: "inline-open" }, top());
  if (!response?.ok) throw new Error("Cannot open fixture");
  return (response.value as { context: string }).context;
}
beforeEach(async () => {
  mocks.tab
    .mockReset()
    .mockResolvedValue({ id: 7, active: true, url, windowId: 1 });
  mocks.permission.mockReset().mockResolvedValue(true);
  mocks.fill.mockReset().mockResolvedValue(2);
  db = new VaultDatabase("inline-" + crypto.randomUUID());
  service = new VaultService(db);
  await service.create("Synthetic", "synthetic-inline-master-42!");
  id = crypto.randomUUID();
  await service.saveItem(
    itemSchema.parse({
      id,
      type: "login",
      title: "Account title",
      username: "private-user",
      password: "private-password",
      urls: [origin],
      createdAt: 1,
      updatedAt: 1,
    }),
  );
  handler = createInlineHandler(service);
});
afterEach(() => {
  db.close();
  vi.useRealTimers();
});
describe("isolated inline boundary", () => {
  it("returns only IDs/titles to its bound iframe and never account values", async () => {
    const context = await open();
    const response = await handler.handle(
      { action: "inline-list", context },
      frame(),
    );
    expect(response?.ok).toBe(true);
    expect(JSON.stringify(response)).toContain("Account title");
    expect(JSON.stringify(response)).not.toMatch(
      /private-user|private-password/,
    );
    await expect(
      handler.handle({ action: "inline-list", context }, top()),
    ).rejects.toThrow("Unauthorized inline frame");
    await expect(
      handler.handle(
        { action: "inline-list", context },
        { ...frame(), documentId: "another-frame" },
      ),
    ).rejects.toThrow("frame changed");
  });
  it("rejects ungranted websites, non-top launchers and changed URLs", async () => {
    mocks.permission.mockResolvedValueOnce(false);
    await expect(open()).rejects.toThrow("Enable Aeglo");
    await expect(
      handler.handle({ action: "inline-open" }, { ...top(), frameId: 2 }),
    ).rejects.toThrow("Website changed");
    const context = await open();
    mocks.tab.mockResolvedValue({
      id: 7,
      active: true,
      url: origin + "/other",
    });
    await expect(
      handler.handle({ action: "inline-list", context }, frame()),
    ).rejects.toThrow("expired");
    expect(mocks.fill).not.toHaveBeenCalled();
  });
  it("binds a fill to the original top document and invalidates the context after success", async () => {
    const context = await open();
    await handler.handle({ action: "inline-list", context }, frame());
    await expect(
      handler.handle(
        { action: "inline-fill", context, id: crypto.randomUUID() },
        frame(),
      ),
    ).rejects.toThrow("no longer matches");
    const response = await handler.handle(
      { action: "inline-fill", context, id },
      frame(),
    );
    expect(response).toEqual({ ok: true, value: { count: 2 } });
    expect(mocks.fill.mock.calls[0]?.[4]).toBe("top-document");
    expect(mocks.fill.mock.calls[0]?.[2].inlineContext).toBe(context);
    await expect(
      handler.handle({ action: "inline-fill", context, id }, frame()),
    ).rejects.toThrow("expired");
  });
  it("refuses fills after lock or menu expiry instead of reporting success", async () => {
    const context = await open();
    service.lock();
    const listing = await handler.handle(
      { action: "inline-list", context },
      frame(),
    );
    expect(listing?.ok && (listing.value as { locked: boolean }).locked).toBe(
      true,
    );
    await expect(
      handler.handle({ action: "inline-fill", context, id }, frame()),
    ).rejects.toThrow("locked or session changed");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 120001);
    await expect(
      handler.handle({ action: "inline-list", context }, frame()),
    ).rejects.toThrow("expired");
    expect(mocks.fill).not.toHaveBeenCalled();
  });
});
