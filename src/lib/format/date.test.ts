import { describe, expect, it } from "vitest";
import { formatDate, formatDateRange } from "./date";

describe("formatDate", () => {
  it("drops the year when it is the current one", () => {
    expect(formatDate("2027-01-05", 2027)).toBe("Jan 5");
    expect(formatDate("2027-01-05", 2026)).toBe("Jan 5, 2027");
  });

  it("never shifts the day, whatever the time zone", () => {
    expect(formatDate("2027-12-31")).toBe("Dec 31, 2027");
  });
});

describe("formatDateRange", () => {
  it("formats both ends, one end, or nothing", () => {
    expect(formatDateRange("2027-01-05", "2027-03-02")).toBe("Jan 5 – Mar 2, 2027");
    expect(formatDateRange("2026-12-01", "2027-01-15")).toBe("Dec 1, 2026 – Jan 15, 2027");
    expect(formatDateRange("2027-01-05", null)).toBe("From Jan 5, 2027");
    expect(formatDateRange(null, "2027-03-02")).toBe("Due Mar 2, 2027");
    expect(formatDateRange(null, null)).toBeNull();
  });
});
