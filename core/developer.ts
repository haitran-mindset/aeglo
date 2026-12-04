import type { Item } from "./schema";
export const developerKinds = [
  { value: "api-key", label: "API Key", fields: ["API key"] },
  { value: "access-token", label: "Access Token", fields: ["Access token"] },
  {
    value: "database",
    label: "Database Credentials",
    fields: [
      "Host",
      "Port",
      "Database",
      "Username",
      "Database password",
      "Connection string",
    ],
  },
  {
    value: "environment",
    label: "Environment Variables",
    fields: ["Environment variables"],
  },
  { value: "json", label: "JSON Secrets", fields: ["JSON secrets"] },
  { value: "recovery", label: "Recovery Codes", fields: ["Recovery codes"] },
] as const;
export const developerMetadata = [
  "Secret type",
  "Project",
  "Environment",
  "Expiration date",
];
export const managedDeveloperFields = new Set<string>([
  ...developerMetadata,
  ...developerKinds.flatMap((kind) => [...kind.fields]),
]);
export function developerValue(item: Item, name: string): string {
  return item.fields.find((field) => field.name === name)?.value ?? "";
}
export function developerKind(item: Item) {
  return (
    developerKinds.find(
      (kind) => kind.value === developerValue(item, "Secret type"),
    ) ?? developerKinds[0]
  );
}
export function expiryStatus(
  item: Item,
  now = Date.now(),
): "Expired" | "Expires soon" | null {
  const value = developerValue(item, "Expiration date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const end = Date.parse(value + "T23:59:59.999Z");
  return end < now
    ? "Expired"
    : end - now <= 30 * 86400000
      ? "Expires soon"
      : null;
}
