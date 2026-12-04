import { browser } from "wxt/browser";
import type { Response } from "../../core/messages";
import "./style.css";
type Listing = {
  locked: boolean;
  origin: string;
  items: { id: string; title: string }[];
  more?: boolean;
};
const context = location.hash.slice(1);
const root = document.getElementById("menu")!;
let busy = false,
  origin = "";
const close = () => {
  if (origin) parent.postMessage({ aeglo: "close" }, origin);
};
async function send<T>(
  action: "inline-list" | "inline-fill" | "inline-popup",
  id?: string,
): Promise<T> {
  const result = (await browser.runtime.sendMessage({
    action,
    context,
    ...(id ? { id } : {}),
  })) as Response<T>;
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
function text(tag: string, value: string, className?: string) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}
function icon(path: string, className: string) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", className);
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}
const header = text("header", "");
header.append(text("strong", "Aeglo"), text("span", "Choose an account"));
const content = text("div", "Loading accounts…", "content");
const status = text("p", "", "status");
status.setAttribute("role", "status");
const footer = document.createElement("button");
footer.className = "open-vault";
footer.textContent = "Open Aeglo";
footer.addEventListener("click", (event) => {
  if (event.isTrusted)
    void send("inline-popup")
      .then(close)
      .catch(() => {
        status.textContent = "Open Aeglo from the browser toolbar.";
      });
});
root.append(header, content, status, footer);
function failure(error: unknown) {
  status.textContent = (error as Error).message;
  status.setAttribute("role", "alert");
}
void send<Listing>("inline-list")
  .then((listing) => {
    origin = listing.origin;
    content.replaceChildren();
    if (listing.locked) {
      content.append(
        text("p", "Your vault is locked. Open Aeglo to unlock it."),
      );
      footer.focus();
      return;
    }
    header.append(text("small", new URL(listing.origin).host));
    if (!listing.items.length)
      content.append(text("p", "No saved logins for this website."));
    const list = document.createElement("div");
    list.className = "accounts";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Saved logins");
    for (const [index, item] of listing.items.entries()) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "account";
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", "false");
      button.tabIndex = index === 0 ? 0 : -1;
      const badge = text("span", "", "account-icon");
      badge.append(
        icon(
          "M15.5 7.5h.01M21 7.5a5.5 5.5 0 0 1-8.7 4.5L5 19.3H2v-3l7.3-7.3A5.5 5.5 0 1 1 21 7.5Z",
          "key-icon",
        ),
      );
      const copy = text("span", "", "account-copy");
      copy.append(text("strong", item.title), text("small", "Fill login"));
      button.append(badge, copy, icon("M7 17 17 7M7 7h10v10", "account-arrow"));
      button.addEventListener("focus", () => {
        for (const option of list.querySelectorAll<HTMLButtonElement>(
          "button",
        )) {
          option.tabIndex = option === button ? 0 : -1;
          option.setAttribute("aria-selected", String(option === button));
        }
      });
      button.addEventListener("click", (event) => {
        if (!event.isTrusted || busy) return;
        busy = true;
        status.setAttribute("role", "status");
        status.textContent = "Filling…";
        for (const option of list.querySelectorAll<HTMLButtonElement>("button"))
          option.disabled = true;
        void send<{ count: number }>("inline-fill", item.id)
          .then(() => {
            status.textContent = "Filled";
            close();
          })
          .catch(failure)
          .finally(() => {
            busy = false;
            for (const option of list.querySelectorAll<HTMLButtonElement>(
              "button",
            ))
              option.disabled = false;
          });
      });
      list.append(button);
    }
    content.append(list);
    if (listing.more)
      content.append(text("small", "More logins are available in Aeglo."));
    list.querySelector<HTMLButtonElement>("button")?.focus();
  })
  .catch((error) => {
    content.textContent =
      "Accounts are unavailable. Reopen the menu from the field.";
    failure(error);
  });
document.addEventListener("keydown", (event) => {
  if (!event.isTrusted) return;
  if (event.key === "Escape") {
    event.preventDefault();
    close();
  }
  if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
    const options = Array.from(
      content.querySelectorAll<HTMLButtonElement>(".account:not(:disabled)"),
    );
    if (!options.length) return;
    event.preventDefault();
    const current = options.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
            options.length;
    options[next]?.focus();
  }
});

// Remove cached account metadata promptly when a lock or context change occurs.
const monitor = setInterval(() => {
  if (busy) return;
  void send<Listing>("inline-list")
    .then((listing) => {
      if (listing.locked) {
        content.textContent = "Your vault is locked. Open Aeglo to unlock it.";
        clearInterval(monitor);
      }
    })
    .catch(() => {
      content.textContent =
        "This menu has expired. Focus the field and reopen it.";
      clearInterval(monitor);
    });
}, 2000);
window.addEventListener("pagehide", () => clearInterval(monitor), {
  once: true,
});
