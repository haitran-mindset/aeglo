import { describe, it, expect, vi, beforeEach } from "vitest";
const api = vi.hoisted(() => ({ get: vi.fn(), executeScript: vi.fn() }));
vi.mock("wxt/browser", () => ({
  browser: {
    tabs: { get: api.get },
    scripting: { executeScript: api.executeScript },
  },
}));
import { executeGuardedFill } from "../core/browser-fill";
const origin = "https://example.invalid",
  url = origin + "/login",
  payload = { mode: "login" as const, password: "synthetic-only" };
beforeEach(() => {
  api.get.mockReset().mockResolvedValue({ active: true, url });
  api.executeScript
    .mockReset()
    .mockResolvedValueOnce([
      {
        documentId: "browser-issued-document",
        frameId: 0,
        result: { url, origin, top: true },
      },
    ])
    .mockResolvedValueOnce([{ result: 1 }]);
});
describe("navigation-bound autofill", () => {
  it("rejects a reopened same-URL document when the inline context belongs to its predecessor", async () => {
    await expect(
      executeGuardedFill(7, origin, payload, () => undefined, "old-document"),
    ).rejects.toThrow("page navigated");
    expect(api.executeScript).toHaveBeenCalledTimes(1);
  });

  it("injects the secret only into the browser-issued probed document", async () => {
    expect(await executeGuardedFill(7, origin, payload, () => undefined)).toBe(
      1,
    );
    expect(api.executeScript.mock.calls[0]?.[0].args).toBeUndefined();
    expect(api.executeScript.mock.calls[1]?.[0].target).toEqual({
      tabId: 7,
      documentIds: ["browser-issued-document"],
    });
  });
  it("rejects navigation between probe and fill", async () => {
    api.get
      .mockResolvedValueOnce({ active: true, url })
      .mockResolvedValueOnce({ active: true, url: origin + "/other" });
    await expect(
      executeGuardedFill(7, origin, payload, () => undefined),
    ).rejects.toThrow("changed");
    expect(api.executeScript).toHaveBeenCalledTimes(1);
  });
  it("rejects a missing document identity, unexpected origin or child frame", async () => {
    for (const result of [
      { result: { url, origin, top: true } },
      {
        documentId: "id",
        result: { url, origin: "https://evil.invalid", top: true },
      },
      { documentId: "id", result: { url, origin, top: false } },
    ]) {
      api.executeScript.mockReset().mockResolvedValueOnce([result]);
      await expect(
        executeGuardedFill(7, origin, payload, () => undefined),
      ).rejects.toThrow();
      expect(api.executeScript).toHaveBeenCalledTimes(1);
    }
  });
  it("rejects a lock during the document probe without dispatching secrets", async () => {
    let valid = true;
    api.executeScript.mockReset().mockImplementationOnce(async () => {
      valid = false;
      return [{ documentId: "id", result: { url, origin, top: true } }];
    });
    await expect(
      executeGuardedFill(7, origin, payload, () => {
        if (!valid) throw new Error("Session changed");
      }),
    ).rejects.toThrow("Session changed");
    expect(api.executeScript).toHaveBeenCalledTimes(1);
  });
  it("rejects an inactive tab or HTTP target before any injection", async () => {
    for (const tab of [
      { active: false, url },
      { active: true, url: "http://example.invalid/login" },
    ]) {
      api.get.mockResolvedValue(tab);
      await expect(
        executeGuardedFill(7, origin, payload, () => undefined),
      ).rejects.toThrow();
      expect(api.executeScript).not.toHaveBeenCalled();
    }
  });
});

it("propagates specific mapping refusal instead of reporting a filled field", async () => {
  api.executeScript
    .mockReset()
    .mockResolvedValueOnce([
      { documentId: "id", frameId: 0, result: { url, origin, top: true } },
    ])
    .mockResolvedValueOnce([
      { result: { error: "Mapped username input is ambiguous." } },
    ]);
  await expect(
    executeGuardedFill(7, origin, payload, () => undefined),
  ).rejects.toThrow("ambiguous");
});
