import { browser } from "wxt/browser";
import type { Response } from "./messages";

type InlineState = {
  input: HTMLInputElement;
  host: HTMLDivElement;
  frame: HTMLIFrameElement;
  context: string;
};
declare global {
  var __aegloInline: InlineState | undefined;
}
export function mountInlineMenu(): () => void {
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial;position:fixed;z-index:2147483647;display:none;";
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent =
    "button{all:initial;box-sizing:border-box;display:grid;place-items:center;width:30px;height:30px;border:0;border-radius:10px;background:#ffcd24;color:#594000;font:700 17px system-ui;cursor:pointer;box-shadow:0 2px 10px #76500030}button:focus-visible{outline:2px solid #946100;outline-offset:2px}iframe{display:block;width:320px;height:300px;max-width:calc(100vw - 16px);border:0;border-radius:14px;box-shadow:0 8px 32px #0003;background:#fffcf7;margin-top:6px}";
  const button = document.createElement("button");
  button.textContent = "A";
  button.type = "button";
  button.title = "Choose an account with Aeglo";
  button.setAttribute("aria-label", "Choose an account with Aeglo");
  button.setAttribute("aria-expanded", "false");
  shadow.append(style, button);
  document.documentElement.append(host);
  let input: HTMLInputElement | null = null,
    frame: HTMLIFrameElement | null = null,
    generation = 0,
    scheduled = 0,
    active = true;
  function close(restore = false) {
    generation++;
    frame?.remove();
    frame = null;
    globalThis.__aegloInline = undefined;
    button.setAttribute("aria-expanded", "false");
    if (restore && input?.isConnected) input.focus();
  }
  function position() {
    scheduled = 0;
    if (!input?.isConnected) {
      close();
      host.style.display = "none";
      return;
    }
    const r = input.getBoundingClientRect();
    if (
      r.width < 50 ||
      r.height < 20 ||
      r.top < 0 ||
      r.bottom > innerHeight ||
      r.right < 0 ||
      r.left > innerWidth
    ) {
      close();
      host.style.display = "none";
      return;
    }
    host.style.display = "block";
    const width = frame ? Math.min(320, innerWidth - 16) : 30;
    host.style.left =
      Math.max(
        8,
        Math.min(innerWidth - width - 8, frame ? r.left : r.right - 34),
      ) + "px";
    const height = frame ? 336 : 30;
    host.style.top =
      Math.max(
        8,
        Math.min(
          innerHeight - height - 8,
          r.bottom + (frame ? 4 : -(r.height + 30) / 2),
        ),
      ) + "px";
  }
  const schedule = () => {
    if (!scheduled) scheduled = requestAnimationFrame(position);
  };
  async function open() {
    if (frame) {
      close(true);
      return;
    }
    if (!input?.isConnected) return;
    if (["one-time-code", "new-password"].includes(input.autocomplete)) {
      void browser.runtime.sendMessage({ action: "open-popup" }).catch(() => {
        button.title = "Open Aeglo from the browser toolbar";
      });
      return;
    }
    const version = ++generation;
    try {
      const response = (await browser.runtime.sendMessage({
        action: "inline-open",
      })) as Response<{ context: string }>;
      if (
        !response.ok ||
        !active ||
        version !== generation ||
        !input?.isConnected
      )
        return;
      frame = document.createElement("iframe");
      frame.title = "Aeglo autofill accounts";
      frame.src =
        browser.runtime.getURL("/inline.html") + "#" + response.value.context;
      frame.setAttribute("allow", "clipboard-write 'none'");
      shadow.append(frame);
      globalThis.__aegloInline = {
        input,
        host,
        frame,
        context: response.value.context,
      };
      button.setAttribute("aria-expanded", "true");
      position();
      frame.addEventListener("load", () => frame?.focus(), { once: true });
    } catch {
      button.title = "Open Aeglo from the browser toolbar";
    }
  }
  const focus = (event: FocusEvent) => {
    const target = event.composedPath()[0];
    if (target === host) return;
    if (
      target instanceof HTMLInputElement &&
      !target.disabled &&
      !target.readOnly &&
      (target.type === "password" ||
        target.autocomplete === "one-time-code" ||
        target.autocomplete === "username" ||
        target.type === "email")
    ) {
      if (input !== target) close();
      input = target;
      position();
    } else {
      close();
      input = null;
      host.style.display = "none";
    }
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      close(true);
      host.style.display = "none";
    }
    if (event.isTrusted && event.altKey && event.key === "ArrowDown" && input) {
      event.preventDefault();
      void open();
    }
  };
  const click = (event: MouseEvent) => {
    if (event.isTrusted) void open();
  };
  const outside = (event: PointerEvent) => {
    if (!event.composedPath().includes(host) && event.target !== input) close();
  };
  const message = (event: MessageEvent) => {
    if (
      frame &&
      event.source === frame.contentWindow &&
      event.origin === browser.runtime.getURL("/").replace(/\/$/, "") &&
      event.data?.aeglo === "close"
    )
      close(true);
  };
  button.addEventListener("click", click);
  document.addEventListener("focusin", focus, true);
  document.addEventListener("keydown", key, true);
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("scroll", schedule, true);
  window.addEventListener("resize", schedule);
  window.addEventListener("message", message);
  return () => {
    active = false;
    close();
    host.remove();
    cancelAnimationFrame(scheduled);
    document.removeEventListener("focusin", focus, true);
    document.removeEventListener("keydown", key, true);
    document.removeEventListener("pointerdown", outside, true);
    document.removeEventListener("scroll", schedule, true);
    window.removeEventListener("resize", schedule);
    window.removeEventListener("message", message);
  };
}
