import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  addDaysToIso,
  countNights,
  getTodayDateOnly,
  parseDateOnly,
} from "./date-only";

describe("parseDateOnly", () => {
  it("accepts a valid date and computes the epoch day", () => {
    const parsed = parseDateOnly("2026-02-28");
    assert.ok(parsed);
    assert.equal(parsed.iso, "2026-02-28");
    assert.equal(parsed.epochDay, Math.floor(Date.UTC(2026, 1, 28) / 86_400_000));
  });

  it("rejects impossible calendar dates instead of rolling them over", () => {
    assert.equal(parseDateOnly("2026-02-31"), null);
    assert.equal(parseDateOnly("2026-04-31"), null);
    assert.equal(parseDateOnly("2026-13-01"), null);
    assert.equal(parseDateOnly("2026-00-10"), null);
    assert.equal(parseDateOnly("2026-06-00"), null);
  });

  it("accepts a real leap day and rejects a non-leap one", () => {
    assert.ok(parseDateOnly("2028-02-29"));
    assert.equal(parseDateOnly("2027-02-29"), null);
  });

  it("rejects wrong formats, out-of-range years and non-strings", () => {
    for (const value of ["2026-2-3", "26-02-03", "2026/02/03", "2026-02-03T10:00", "", "   "]) {
      assert.equal(parseDateOnly(value), null);
    }
    assert.equal(parseDateOnly("1999-12-31"), null);
    assert.equal(parseDateOnly("2101-01-01"), null);
    assert.equal(parseDateOnly(20260228), null);
    assert.equal(parseDateOnly(null), null);
    assert.equal(parseDateOnly(undefined), null);
    assert.equal(parseDateOnly({ iso: "2026-02-28" }), null);
  });

  it("trims surrounding whitespace", () => {
    assert.equal(parseDateOnly("  2026-02-28 ")?.iso, "2026-02-28");
  });
});

describe("countNights", () => {
  it("counts nights as a half-open interval [checkIn, checkOut)", () => {
    const checkIn = parseDateOnly("2026-05-01");
    const checkOut = parseDateOnly("2026-05-04");
    assert.ok(checkIn && checkOut);
    assert.equal(countNights(checkIn, checkOut), 3);
    assert.equal(countNights(checkIn, checkIn), 0);
  });

  it("is negative when check-out precedes check-in", () => {
    const checkIn = parseDateOnly("2026-05-04");
    const checkOut = parseDateOnly("2026-05-01");
    assert.ok(checkIn && checkOut);
    assert.equal(countNights(checkIn, checkOut), -3);
  });
});

describe("addDaysToIso", () => {
  it("adds days across month and year boundaries", () => {
    assert.equal(addDaysToIso("2026-12-30", 3), "2027-01-02");
    assert.equal(addDaysToIso("2026-02-28", 1), "2026-03-01");
    assert.equal(addDaysToIso("2026-01-01", -1), "2025-12-31");
  });

  it("returns an empty string for an invalid base date", () => {
    assert.equal(addDaysToIso("2026-02-31", 1), "");
    assert.equal(addDaysToIso("not-a-date", 1), "");
  });
});

describe("getTodayDateOnly", () => {
  it("resolves the calendar date in the requested time zone", () => {
    // 2025-12-31T21:30Z — это уже 1 января в Москве (+03:00), но ещё 31 декабря в UTC.
    const instant = new Date("2025-12-31T21:30:00Z");
    assert.equal(getTodayDateOnly("Europe/Moscow", instant).iso, "2026-01-01");
    assert.equal(getTodayDateOnly("UTC", instant).iso, "2025-12-31");
  });
});
