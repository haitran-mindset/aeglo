import { browser } from "wxt/browser";
import type { Request, Response } from "../core/messages";
let sessionToken: string | null = null;
let generation = 0;
export function clearSession(): void {
  sessionToken = null;
  generation++;
}
export async function request<T = void>(message: Request): Promise<T> {
  const started = generation;
  const response = (await browser.runtime.sendMessage({
    request: message,
    sessionToken: sessionToken ?? undefined,
  })) as Response<T>;
  if (!response || !response.ok)
    throw new Error(
      response && !response.ok
        ? response.error
        : "Extension background is unavailable. Reopen Aeglo.",
    );
  if (
    started !== generation &&
    ["state", "backup", "export", "preview-backup", "pending"].includes(
      message.action,
    )
  )
    throw new Error("Session changed. Refreshing vault.");
  if (message.action === "state") {
    sessionToken = (response.value as { sessionToken: string | null })
      .sessionToken;
  }
  return response.value;
}
export function download(
  raw: string,
  name: string,
  mime = "application/json",
): void {
  const url = URL.createObjectURL(new Blob([raw], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function copy(value: string): Promise<void> {
  await navigator.clipboard.writeText(value);
}
