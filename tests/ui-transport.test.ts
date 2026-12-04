import { describe, it, expect, vi, beforeEach } from "vitest";
const transport = vi.hoisted(() => ({ sendMessage: vi.fn() }));
vi.mock("wxt/browser", () => ({
  browser: { runtime: { sendMessage: transport.sendMessage } },
}));
import { request, clearSession } from "../ui/api";
beforeEach(() => {
  clearSession();
  transport.sendMessage.mockReset();
});
describe("invalidated UI response handling", () => {
  it.each(["export", "backup", "preview-backup", "pending"] as const)(
    "does not deliver a late %s response after lock invalidation",
    async (action) => {
      let complete!: (value: unknown) => void;
      transport.sendMessage.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            complete = resolve;
          }),
      );
      const input =
        action === "export"
          ? { action, password: "synthetic-only", format: "json" as const }
          : action === "backup"
            ? { action, password: "synthetic-only" }
            : action === "preview-backup"
              ? { action, password: "synthetic-only", raw: "{}" }
              : { action };
      const result = request(input);
      clearSession();
      complete({ ok: true, value: "synthetic-secret-export" });
      await expect(result).rejects.toThrow("Session changed");
    },
  );
  it("still allows a successful unlock response that triggers an expected session change", async () => {
    transport.sendMessage.mockImplementationOnce(async () => {
      clearSession();
      return { ok: true, value: null };
    });
    await expect(
      request({
        action: "unlock",
        id: crypto.randomUUID(),
        password: "synthetic-only",
      }),
    ).resolves.toBeNull();
  });
});
