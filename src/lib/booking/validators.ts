import type { FieldErrors } from "./types";
import { parseDateOnly, type DateOnly } from "./date-only";

export type FieldCheck<T> = { ok: true; value: T } | { ok: false; error: string };

export type StayDatesCheck = {
  errors: FieldErrors;
  checkIn?: DateOnly;
  checkOut?: DateOnly;
};

/**
 * Проверяет даты заезда и выезда. Используется и на клиенте для быстрой
 * подсказки, и на сервере как часть обязательной проверки запроса.
 */
export function validateStayDates(
  rawCheckIn: unknown,
  rawCheckOut: unknown,
  todayEpochDay: number,
): StayDatesCheck {
  const errors: FieldErrors = {};

  const checkIn = parseDateOnly(rawCheckIn);
  if (!checkIn) {
    const isEmpty = typeof rawCheckIn === "string" && rawCheckIn.trim() === "";
    errors.checkIn = isEmpty
      ? "Укажите дату заезда."
      : "Укажите корректную дату заезда в формате ГГГГ-ММ-ДД.";
  }

  const checkOut = parseDateOnly(rawCheckOut);
  if (!checkOut) {
    const isEmpty = typeof rawCheckOut === "string" && rawCheckOut.trim() === "";
    errors.checkOut = isEmpty
      ? "Укажите дату выезда."
      : "Укажите корректную дату выезда в формате ГГГГ-ММ-ДД.";
  }

  if (checkIn && checkIn.epochDay < todayEpochDay) {
    errors.checkIn = "Дата заезда не может быть в прошлом.";
  }

  if (checkIn && checkOut && checkOut.epochDay <= checkIn.epochDay) {
    errors.checkOut = "Дата выезда должна быть позже даты заезда.";
  }

  return {
    errors,
    ...(checkIn && !errors.checkIn ? { checkIn } : {}),
    ...(checkOut && !errors.checkOut ? { checkOut } : {}),
  };
}

export function validateGuestCount(value: unknown, capacity: number): FieldCheck<number> {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > capacity
  ) {
    return {
      ok: false,
      error: `Можно выбрать от 1 до ${capacity} ${capacity === 1 ? "гостя" : "гостей"}.`,
    };
  }

  return { ok: true, value };
}

export function validateGuestName(value: unknown): FieldCheck<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "Укажите имя гостя." };
  }

  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 200) {
    return { ok: false, error: "Имя гостя должно содержать от 2 до 200 символов." };
  }
  if (/[\u0000-\u001F\u007F]/.test(name)) {
    return { ok: false, error: "Имя гостя содержит недопустимые символы." };
  }
  if (/^[=+@-]/.test(name)) {
    return { ok: false, error: "Имя гостя не должно начинаться с символа =, +, @ или -." };
  }

  return { ok: true, value: name };
}

export function validateGuestPhone(value: unknown): FieldCheck<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "Укажите телефон гостя." };
  }

  const phone = value.trim();
  if (phone.length < 5 || phone.length > 30 || !/^\+?[0-9()\- ]+$/.test(phone)) {
    return {
      ok: false,
      error: "Укажите телефон в формате +7 900 000-00-00: цифры, пробелы, скобки, дефис и + в начале.",
    };
  }

  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return { ok: false, error: "Телефон должен содержать от 10 до 15 цифр." };
  }

  return { ok: true, value: phone };
}

export function validateGuestEmail(value: unknown): FieldCheck<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "Укажите email гостя." };
  }

  const email = value.trim().toLowerCase();
  if (
    email.length < 5 ||
    email.length > 254 ||
    /[\u0000-\u0020\u007F]/.test(email) ||
    /^[=+@-]/.test(email) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
  ) {
    return { ok: false, error: "Укажите корректный email, например name@example.com." };
  }

  return { ok: true, value: email };
}
