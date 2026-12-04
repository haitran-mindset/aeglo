import { mountInlineMenu } from "../core/inline-controller";
import { defineContentScript } from "wxt/utils/define-content-script";
import { browser } from "wxt/browser";
export default defineContentScript({
  matches: ["https://*/*"],
  registration: "runtime",
  main(ctx) {
    const isolated = globalThis as typeof globalThis & {
      __aegloActive?: boolean;
    };
    if (
      window.top !== window ||
      location.protocol !== "https:" ||
      isolated.__aegloActive
    )
      return;
    isolated.__aegloActive = true;
    const unmountInline = mountInlineMenu();
    const handler = (event: Event) => {
      if (!event.isTrusted || !(event.target instanceof HTMLFormElement))
        return;
      const form = event.target;
      const visible = (el: HTMLInputElement) => {
        const r = el.getBoundingClientRect();
        if (
          el.disabled ||
          el.readOnly ||
          r.width <= 5 ||
          r.height <= 5 ||
          r.right <= 0 ||
          r.bottom <= 0 ||
          r.left >= innerWidth ||
          r.top >= innerHeight
        )
          return false;
        let parent: Element | null = el;
        for (let depth = 0; parent && depth < 100; depth++) {
          const style = getComputedStyle(parent);
          if (
            style.visibility !== "visible" ||
            style.display === "none" ||
            Number(style.opacity) <= 0.01 ||
            parent.hasAttribute("hidden") ||
            parent.hasAttribute("inert")
          )
            return false;
          parent = parent.parentElement;
        }
        return parent === null;
      };
      const passwords = [
        ...form.querySelectorAll<HTMLInputElement>('input[type="password"]'),
      ].filter(visible);
      const password =
        passwords.find((p) => p.autocomplete === "new-password") ??
        (passwords.length === 1 ? passwords[0] : undefined);
      const user = [...form.querySelectorAll<HTMLInputElement>("input")]
        .filter(visible)
        .find(
          (i) =>
            i.autocomplete === "username" ||
            i.type === "email" ||
            /user|email|login/i.test(i.name + i.id),
        );
      if (!password?.value) {
        if (!passwords.length && user?.value)
          void browser.runtime
            .sendMessage({ action: "capture-username", username: user.value })
            .catch(() => undefined);
        return;
      }
      void browser.runtime
        .sendMessage({
          action: "capture",
          username: user?.value ?? "",
          password: password.value,
        })
        .catch(() => undefined);
    };
    document.addEventListener("submit", handler, true);
    ctx.onInvalidated(() => {
      document.removeEventListener("submit", handler, true);
      unmountInline();
      delete isolated.__aegloActive;
    });
  },
});
