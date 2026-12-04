import { test, expect } from "@playwright/test";
import { launchExtension, createVault, rpc } from "./helpers";
test("requires an actual host grant before registering a website content script", async () => {
  const app = await launchExtension(false);
  try {
    await createVault(app.page);
    const result = await rpc(app.page, {
      action: "enable-site",
      origin: "https://login.aeglo.test",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("permission is required");
    const scripts = await app.page.evaluate(async () => {
      const api = (
        globalThis as unknown as {
          chrome: {
            scripting: {
              getRegisteredContentScripts: () => Promise<unknown[]>;
            };
          };
        }
      ).chrome;
      return api.scripting.getRegisteredContentScripts();
    });
    expect(scripts).toEqual([]);
  } finally {
    await app.close();
  }
});
