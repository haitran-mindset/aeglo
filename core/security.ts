import type { Item } from "./schema";
export function matchesOrigin(savedUrl: string, targetUrl: string): boolean {
  try {
    const saved = new URL(savedUrl),
      target = new URL(targetUrl);
    return (
      saved.protocol === "https:" &&
      target.protocol === "https:" &&
      !saved.username &&
      !saved.password &&
      !target.username &&
      !target.password &&
      saved.origin === target.origin
    );
  } catch {
    return false;
  }
}
export function safeWebsite(input: string): string | undefined {
  try {
    const url = new URL(input);
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
export type Issue = {
  id: string;
  title: string;
  detail: string;
  severity: "high" | "medium" | "info";
};
export function auditItems(items: Item[], now = Date.now()): Issue[] {
  const active = items.filter((i) => i.status === "active");
  const counts = new Map<string, number>();
  const identity = (item: Item) =>
    `${item.type}\0${item.username}\0${item.urls[0] ?? ""}`;
  const duplicates = new Map<string, number>();
  for (const item of active)
    if (item.type === "login")
      duplicates.set(identity(item), (duplicates.get(identity(item)) ?? 0) + 1);
  for (const item of active)
    if (item.password)
      counts.set(item.password, (counts.get(item.password) ?? 0) + 1);
  const issues: Issue[] = [];
  for (const item of active) {
    const add = (title: string, detail: string, severity: Issue["severity"]) =>
      issues.push({ id: item.id, title, detail, severity });
    if (item.type === "login" && !item.password)
      add("Missing password", "This login has no password saved.", "medium");
    if (
      item.password &&
      (item.password.length < 12 ||
        /^(.)\1+$/.test(item.password) ||
        /^(password|qwerty|123456)/i.test(item.password))
    )
      add(
        "Weak password",
        "Use a unique, randomly generated password.",
        "high",
      );
    if (item.password && (counts.get(item.password) ?? 0) > 1)
      add(
        "Reused password",
        "This password is shared by multiple items.",
        "high",
      );
    if (item.urls.some((u) => u.startsWith("http:")))
      add(
        "Unencrypted website",
        "HTTP can expose credentials in transit.",
        "high",
      );
    if (item.type === "login" && !item.totp)
      add(
        "No authenticator saved",
        "Consider two-factor authentication where available. A separately stored factor provides stronger independence.",
        "info",
      );
    if (item.password && now - item.updatedAt > 365 * 86400000)
      add(
        "Review older password",
        "Age alone does not require a password change. Review if exposure is suspected.",
        "info",
      );
    for (const field of item.fields)
      if (
        field.kind === "date" &&
        /expir/i.test(field.name) &&
        field.value &&
        Date.parse(field.value) < now
      )
        add("Expired item", `${field.name} has passed.`, "medium");
    if (item.type === "card") {
      const expiry = item.fields.find(
        (f) => f.name.toLowerCase() === "expiration month (yyyy-mm)",
      )?.value;
      if (expiry && /^\d{4}-(0[1-9]|1[0-2])$/.test(expiry)) {
        const [year, month] = expiry.split("-").map(Number);
        if (Date.UTC(year!, month!, 1) < now)
          add(
            "Expired credit card",
            "The saved expiration month has passed.",
            "medium",
          );
      }
    }
    if (item.type === "login" && (duplicates.get(identity(item)) ?? 0) > 1)
      add(
        "Duplicate login",
        "Another item has the same username and website.",
        "medium",
      );
  }
  return issues;
}
