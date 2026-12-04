import { describe, it, expect } from "vitest";
import { formatCalendarDate, formatDateTime } from "../ui/format-date";
const timestamp = Date.UTC(2026, 11, 4, 12, 34, 56);
describe("English date presentation", () => {
  it("uses English month and time markers in local-time mode", () => {
    expect(formatDateTime(timestamp)).toMatch(/^Dec \d{1,2}, 2026, .*(AM|PM)$/);
    expect(formatCalendarDate(timestamp)).toMatch(/^Dec \d{1,2}, 2026$/);
  });
  it("keeps exact ISO output for the existing preference", () => {
    expect(formatDateTime(timestamp, "iso")).toBe("2026-12-04T12:34:56.000Z");
    expect(formatCalendarDate(timestamp, "iso")).toBe("2026-12-04");
  });
  it("uses an English fallback for invalid dates", () => {
    expect(formatDateTime(NaN)).toBe("Unknown date");
    expect(formatCalendarDate(Infinity)).toBe("Unknown date");
  });
});
