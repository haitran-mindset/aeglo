import { browser } from "wxt/browser";
import { fillDocument, type FillPayload } from "./autofill";
import { matchesOrigin } from "./security";
import { VaultError } from "./vault-service";

export async function executeGuardedFill(
  tabId: number,
  origin: string,
  payload: FillPayload,
  assertSession: () => void,
  expectedDocumentId?: string,
): Promise<number> {
  assertSession();
  const before = await browser.tabs.get(tabId);
  assertSession();
  if (!before.active || !before.url || !matchesOrigin(origin, before.url))
    throw new VaultError(
      "Website changed. Open the intended website and retry.",
    );
  const [probe] = await browser.scripting.executeScript({
    target: { tabId, frameIds: [0] },
    world: "ISOLATED",
    func: () => ({
      url: location.href,
      origin: location.origin,
      top: window.top === window,
    }),
  });
  assertSession();
  if (
    !probe?.documentId ||
    (expectedDocumentId !== undefined &&
      probe.documentId !== expectedDocumentId) ||
    !probe.result?.top ||
    probe.result.url !== before.url ||
    probe.result.origin !== origin
  )
    throw new VaultError(
      "The page navigated before autofill. Retry from the current page.",
    );
  const current = await browser.tabs.get(tabId);
  assertSession();
  if (!current.active || current.url !== before.url)
    throw new VaultError(
      "Website changed. Open the intended website and retry.",
    );
  // Bind the secret-bearing operation to the browser-issued document identity,
  // including when a navigation reloads the exact same URL.
  const [result] = await browser.scripting.executeScript({
    target: { tabId, documentIds: [probe.documentId] },
    world: "ISOLATED",
    func: fillDocument,
    args: [origin, before.url, payload],
  });
  if (
    result?.result &&
    typeof result.result === "object" &&
    "error" in result.result
  )
    throw new VaultError(result.result.error);
  return typeof result?.result === "number" ? result.result : 0;
}
