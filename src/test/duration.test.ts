/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { formatDuration } from "../lib/duration";

describe("formatDuration", () => {
  test("Jan 2023 to Dec 2026 is 3 yrs 11 mos", () => {
    expect(formatDuration("2023-01-01", new Date(2026, 11, 3))).toBe("3 yrs 11 mos");
  });
  test("exact years drop the months", () => {
    expect(formatDuration("2023-01-01", new Date(2025, 0, 1))).toBe("2 yrs");
  });
  test("under a year shows months only", () => {
    expect(formatDuration("2023-01-15", new Date(2023, 2, 10))).toBe("1 mo");
  });
});
