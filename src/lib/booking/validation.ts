import { getRoomById, type Room } from "@/data/rooms";

import { countNights, type DateOnly } from "./date-only";
import { getHotelToday } from "./time";
import type { FieldErrors } from "./types";
import {
  validateGuestCount,
  validateGuestEmail,
  validateGuestName,
  validateGuestPhone,
  validateStayDates,
} from "./validators";

export type StayQuoteInput = {
  room: Room;
  checkIn: string;
  checkOut: string;
  nights: number;
  pricePerNight: number;
  totalPrice: number;
};

export type BookingRequest = StayQuoteInput & {
  guestCount: number;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
};

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; fields: FieldErrors };

const MAX_TOTAL_PRICE = 100_000_000;
const FALLBACK_MAX_GUESTS = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseStayBase(value: Record<string, unknown>): ParseResult<StayQuoteInput> {
  const fields: FieldErrors = {};

  const room =
    typeof value.roomId === "string" ? getRoomById(value.roomId.trim()) : undefined;
  if (!room) {
    fields.roomId = "Выберите домик из каталога.";
  }

  const today = getHotelToday();
  const dates = validateStayDates(value.checkIn, value.checkOut, today.epochDay);
  Object.assign(fields, dates.errors);

  if (Object.keys(fields).length > 0 || !room || !dates.checkIn || !dates.checkOut) {
    return { ok: false, fields };
  }

  const nights = countNights(dates.checkIn, dates.checkOut);
  const pricePerNight = room.pricePerNight;
  const totalPrice = nights * pricePerNight;

  if (
    nights < 1 ||
    !Number.isSafeInteger(totalPrice) ||
    totalPrice <= 0 ||
    totalPrice > MAX_TOTAL_PRICE
  ) {
    return {
      ok: false,
      fields: {
        form: "Не удалось рассчитать стоимость проживания. Измените даты или выберите другой домик.",
      },
    };
  }

  return {
    ok: true,
    value: {
      room,
      checkIn: dates.checkIn.iso,
      checkOut: dates.checkOut.iso,
      nights,
      pricePerNight,
      totalPrice,
    },
  };
}

export function parseAvailabilityRequest(value: unknown): ParseResult<StayQuoteInput> {
  if (!isRecord(value)) {
    return { ok: false, fields: { form: "Некорректный формат запроса." } };
  }

  return parseStayBase(value);
}

export function parseBookingRequest(value: unknown): ParseResult<BookingRequest> {
  if (!isRecord(value)) {
    return { ok: false, fields: { form: "Некорректный формат запроса." } };
  }

  const base = parseStayBase(value);
  const fields: FieldErrors = base.ok ? {} : { ...base.fields };

  const room = base.ok
    ? base.value.room
    : typeof value.roomId === "string"
      ? getRoomById(value.roomId.trim())
      : undefined;

  const guestCount = validateGuestCount(value.guestCount, room?.capacity ?? FALLBACK_MAX_GUESTS);
  if (!guestCount.ok) {
    fields.guestCount = guestCount.error;
  }

  const guestName = validateGuestName(value.guestName);
  if (!guestName.ok) {
    fields.guestName = guestName.error;
  }

  const guestPhone = validateGuestPhone(value.guestPhone);
  if (!guestPhone.ok) {
    fields.guestPhone = guestPhone.error;
  }

  const guestEmail = validateGuestEmail(value.guestEmail);
  if (!guestEmail.ok) {
    fields.guestEmail = guestEmail.error;
  }

  if (value.consent !== true) {
    fields.consent = "Нужно согласие на обработку персональных данных.";
  }

  if (!base.ok || Object.keys(fields).length > 0) {
    return { ok: false, fields };
  }

  if (!guestCount.ok || !guestName.ok || !guestPhone.ok || !guestEmail.ok) {
    return { ok: false, fields };
  }

  return {
    ok: true,
    value: {
      ...base.value,
      guestCount: guestCount.value,
      guestName: guestName.value,
      guestPhone: guestPhone.value,
      guestEmail: guestEmail.value,
    },
  };
}

export type { DateOnly };
