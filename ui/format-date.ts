export type DateDisplayFormat = "locale" | "iso";

// English UI, local timezone; keep the stored "locale" preference compatible.
export function formatDateTime(
  timestamp: number,
  format: DateDisplayFormat = "locale",
): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "Unknown date";
  return format === "iso"
    ? date.toISOString()
    : date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      });
}
export function formatCalendarDate(
  timestamp: number,
  format: DateDisplayFormat = "locale",
): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "Unknown date";
  return format === "iso"
    ? date.toISOString().slice(0, 10)
    : date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}
