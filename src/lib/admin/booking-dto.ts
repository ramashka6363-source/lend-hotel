import { parseDateOnly } from "@/lib/booking/date-only";

import type { AdminBooking, AdminBookingStatus } from "./types";

const BOOKING_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const ROOM_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
const MAX_TOTAL_PRICE = 100_000_000;
const MAX_ADMIN_NOTE_LENGTH = 1_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseStatus(value: unknown): AdminBookingStatus | null {
  return value === "confirmed" || value === "cancelled" ? value : null;
}

function isBoundedString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.length <= maxLength;
}

/**
 * Проверяет ответ Apps Script и возвращает DTO только с известными полями.
 * Некорректные данные считаются ошибкой вышестоящего сервиса.
 */
export function toAdminBooking(value: unknown): AdminBooking | null {
  if (!isRecord(value)) {
    return null;
  }

  const {
    bookingId,
    createdAt,
    roomId,
    checkIn,
    checkOut,
    guestCount,
    guestName,
    guestPhone,
    guestEmail,
    totalPrice,
    status: rawStatus,
    adminNote,
  } = value;

  if (typeof bookingId !== "string" || !BOOKING_ID_PATTERN.test(bookingId)) {
    return null;
  }

  if (
    !isBoundedString(createdAt, 64) ||
    createdAt.trim() === "" ||
    Number.isNaN(Date.parse(createdAt))
  ) {
    return null;
  }

  if (typeof roomId !== "string" || !ROOM_ID_PATTERN.test(roomId)) {
    return null;
  }

  const parsedCheckIn = parseDateOnly(checkIn);
  const parsedCheckOut = parseDateOnly(checkOut);
  if (
    !parsedCheckIn ||
    !parsedCheckOut ||
    parsedCheckOut.epochDay <= parsedCheckIn.epochDay
  ) {
    return null;
  }

  if (
    typeof guestCount !== "number" ||
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 20
  ) {
    return null;
  }

  if (
    !isBoundedString(guestName, 200) ||
    guestName.trim() === "" ||
    !isBoundedString(guestPhone, 30) ||
    guestPhone.trim() === "" ||
    !isBoundedString(guestEmail, 254) ||
    guestEmail.trim() === ""
  ) {
    return null;
  }

  if (
    typeof totalPrice !== "number" ||
    !Number.isInteger(totalPrice) ||
    totalPrice <= 0 ||
    totalPrice > MAX_TOTAL_PRICE
  ) {
    return null;
  }

  const status = parseStatus(rawStatus);
  if (!status) {
    return null;
  }

  if (typeof adminNote !== "string" || adminNote.length > MAX_ADMIN_NOTE_LENGTH) {
    return null;
  }

  return {
    bookingId,
    createdAt: createdAt.trim(),
    roomId,
    checkIn: parsedCheckIn.iso,
    checkOut: parsedCheckOut.iso,
    guestCount,
    guestName,
    guestPhone,
    guestEmail,
    totalPrice,
    status,
    adminNote,
  };
}
