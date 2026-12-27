import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseDateOnly } from "./date-only";
import {
  validateGuestCount,
  validateGuestEmail,
  validateGuestName,
  validateGuestPhone,
  validateStayDates,
} from "./validators";

const epochDay = (iso: string): number => {
  const parsed = parseDateOnly(iso);
  assert.ok(parsed);
  return parsed.epochDay;
};

describe("validateStayDates", () => {
  const today = epochDay("2026-06-10");

  it("accepts a valid future stay and returns parsed dates", () => {
    const result = validateStayDates("2026-06-10", "2026-06-12", today);
    assert.deepEqual(result.errors, {});
    assert.equal(result.checkIn?.iso, "2026-06-10");
    assert.equal(result.checkOut?.iso, "2026-06-12");
  });

  it("allows check-in on the current day", () => {
    assert.deepEqual(validateStayDates("2026-06-10", "2026-06-11", today).errors, {});
  });

  it("rejects check-in in the past", () => {
    assert.equal(
      validateStayDates("2026-06-09", "2026-06-11", today).errors.checkIn,
      "Дата заезда не может быть в прошлом.",
    );
  });

  it("rejects check-out on the same day or earlier (half-open interval)", () => {
    assert.equal(
      validateStayDates("2026-06-10", "2026-06-10", today).errors.checkOut,
      "Дата выезда должна быть позже даты заезда.",
    );
    assert.equal(
      validateStayDates("2026-06-12", "2026-06-11", today).errors.checkOut,
      "Дата выезда должна быть позже даты заезда.",
    );
  });

  it("distinguishes empty from malformed dates", () => {
    assert.equal(validateStayDates("", "2026-06-12", today).errors.checkIn, "Укажите дату заезда.");
    assert.equal(
      validateStayDates("2026-02-31", "2026-06-12", today).errors.checkIn,
      "Укажите корректную дату заезда в формате ГГГГ-ММ-ДД.",
    );
  });
});

describe("validateGuestCount", () => {
  it("accepts integers within capacity", () => {
    assert.deepEqual(validateGuestCount(1, 4), { ok: true, value: 1 });
    assert.deepEqual(validateGuestCount(4, 4), { ok: true, value: 4 });
  });

  it("rejects zero, negatives, fractions, overflow and non-numbers", () => {
    for (const value of [0, -1, 1.5, 5, "3", null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(validateGuestCount(value, 4).ok, false, `value: ${String(value)}`);
    }
  });
});

describe("validateGuestName", () => {
  it("trims and collapses internal whitespace", () => {
    assert.deepEqual(validateGuestName("  Иван   Петров "), { ok: true, value: "Иван Петров" });
  });

  it("rejects too short, too long and formula-leading names", () => {
    assert.equal(validateGuestName("И").ok, false);
    assert.equal(validateGuestName("a".repeat(201)).ok, false);
    for (const value of ["=cmd", "+1", "@x", "-x"]) {
      assert.equal(validateGuestName(value).ok, false, `value: ${value}`);
    }
  });

  it("rejects control characters and non-strings", () => {
    assert.equal(validateGuestName("Иван\u0000").ok, false);
    assert.equal(validateGuestName(42).ok, false);
  });
});

describe("validateGuestPhone", () => {
  it("accepts formatted numbers with 10–15 digits", () => {
    assert.deepEqual(validateGuestPhone("+7 900 000-00-00"), {
      ok: true,
      value: "+7 900 000-00-00",
    });
    assert.deepEqual(validateGuestPhone("8 (900) 123-45-67"), {
      ok: true,
      value: "8 (900) 123-45-67",
    });
  });

  it("rejects letters, too few digits, too many digits and non-strings", () => {
    assert.equal(validateGuestPhone("+7 900 call-me").ok, false);
    assert.equal(validateGuestPhone("123").ok, false);
    assert.equal(validateGuestPhone(`+7${"9".repeat(20)}`).ok, false);
    assert.equal(validateGuestPhone(79000000000).ok, false);
  });
});

describe("validateGuestEmail", () => {
  it("lowercases and trims a valid address", () => {
    assert.deepEqual(validateGuestEmail("  NAME@Example.COM "), {
      ok: true,
      value: "name@example.com",
    });
  });

  it("rejects malformed addresses and formula-leading values", () => {
    for (const value of [
      "name@example",
      "name@.com",
      "name example@mail.com",
      "=cmd@evil.com",
      "@x.com",
      "a@b.c",
      "a".repeat(250) + "@example.com",
    ]) {
      assert.equal(validateGuestEmail(value).ok, false, `value: ${value}`);
    }
  });

  it("rejects non-strings", () => {
    assert.equal(validateGuestEmail(null).ok, false);
    assert.equal(validateGuestEmail(123).ok, false);
  });
});
