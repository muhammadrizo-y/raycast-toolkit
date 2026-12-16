import { describe, expect, it } from "vitest";
import { formatRelativeDate } from "../src/date/index";

// Wednesday, December 16, 2026 at noon, local time.
const now = new Date(2026, 11, 16, 12, 0, 0).getTime();

describe("formatRelativeDate", () => {
  it("formats recent and same-day offsets", () => {
    expect(formatRelativeDate(now - 30_000, now)).toBe("now");
    expect(formatRelativeDate(now - 5 * 60_000, now)).toBe("5m");
    expect(formatRelativeDate(now - 2 * 3_600_000, now)).toBe("2h");
  });

  it("formats yesterday, earlier in the week, and older dates", () => {
    expect(formatRelativeDate(new Date(2026, 11, 15, 12).getTime(), now)).toBe(
      "1d",
    );
    expect(formatRelativeDate(new Date(2026, 11, 14, 12).getTime(), now)).toBe(
      "Mon 14",
    );
    expect(formatRelativeDate(new Date(2026, 8, 1, 12).getTime(), now)).toBe(
      "Sep 1",
    );
    expect(formatRelativeDate(new Date(2025, 11, 1, 12).getTime(), now)).toBe(
      "2025",
    );
  });
});
