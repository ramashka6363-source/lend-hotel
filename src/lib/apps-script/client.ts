import { createHmac, randomBytes } from "node:crypto";

export type AppsScriptAction =
  | "checkAvailability"
  | "createBooking"
  | "getBooking"
  | "listBookings"
  | "updateBookingStatus";

export type AppsScriptBooking = {
  bookingId: string;
  createdAt: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  totalPrice: number;
  status: string;
  adminNote: string;
};

export type AppsScriptPayloadMap = {
  checkAvailability: {
    roomId: string;
    checkIn: string;
    checkOut: string;
  };
  createBooking: {
    roomId: string;
    checkIn: string;
    checkOut: string;
    guestCount: number;
    guestName: string;
    guestPhone: string;
    guestEmail: string;
    totalPrice: number;
  };
  getBooking: { bookingId: string };
  listBookings: { status?: "confirmed" | "cancelled"; roomId?: string };
  updateBookingStatus: {
    bookingId: string;
    status: "confirmed" | "cancelled";
    adminNote?: string;
  };
};

export type AppsScriptDataMap = {
  checkAvailability: {
    roomId: string;
    checkIn: string;
    checkOut: string;
    available: boolean;
  };
  createBooking: { booking: AppsScriptBooking };
  getBooking: { booking: AppsScriptBooking };
  listBookings: { bookings: AppsScriptBooking[] };
  updateBookingStatus: { booking: AppsScriptBooking };
};

export class AppsScriptError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AppsScriptError";
    this.code = code;
  }
}

const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_PAYLOAD_LENGTH = 20_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isPlaceholder(value: string): boolean {
  return /^(replace-with|change-me|your[-_]|example)/i.test(value) || /REPLACE_ME/i.test(value);
}

type AppsScriptConfig = {
  url: string;
  secret: string;
};

function readConfig(): AppsScriptConfig {
  const url = process.env.APPS_SCRIPT_URL?.trim();
  const secret = process.env.APPS_SCRIPT_SIGNING_SECRET?.trim();

  if (!url || !secret || secret.length < 16 || isPlaceholder(secret) || isPlaceholder(url)) {
    throw new AppsScriptError(
      "SERVICE_NOT_CONFIGURED",
      "Сервис бронирования не настроен на сервере.",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new AppsScriptError("SERVICE_NOT_CONFIGURED", "Некорректный URL сервиса бронирования.");
  }

  if (
    parsedUrl.protocol !== "https:" ||
    parsedUrl.hostname !== "script.google.com" ||
    !parsedUrl.pathname.endsWith("/exec")
  ) {
    throw new AppsScriptError("SERVICE_NOT_CONFIGURED", "Некорректный URL сервиса бронирования.");
  }

  return { url: parsedUrl.toString(), secret };
}

function readErrorEnvelope(value: unknown): { code: string; message: string } {
  if (
    !isRecord(value) ||
    typeof value.success !== "boolean" ||
    !isRecord(value.error) ||
    typeof value.error.code !== "string" ||
    !/^[A-Z0-9_]{1,64}$/.test(value.error.code)
  ) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ сервиса бронирования.");
  }

  return {
    code: value.error.code,
    message: typeof value.error.message === "string" ? value.error.message : "Ошибка сервиса.",
  };
}

/**
 * JSON.stringify с экранированием не-ASCII символов в \uXXXX.
 * Каноническая строка подписи остаётся ASCII, поэтому Node.js и Apps Script
 * одинаково её кодируют; JSON.parse в Apps Script восстанавливает исходный текст.
 */
function serializePayload(payload: unknown): string {
  return JSON.stringify(payload).replace(
    /[\u007F-\uFFFF]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

/**
 * Отправляет подписанный POST в Google Apps Script и возвращает поле data
 * только при success: true. Секреты и тело запроса не попадают в логи.
 */
export async function callAppsScript<A extends AppsScriptAction>(
  action: A,
  payload: AppsScriptPayloadMap[A],
): Promise<unknown> {
  const config = readConfig();
  const payloadString = serializePayload(payload);

  if (payloadString.length > MAX_PAYLOAD_LENGTH) {
    throw new AppsScriptError("INVALID_REQUEST", "Слишком большой запрос к сервису бронирования.");
  }

  const timestamp = Date.now();
  const nonce = randomBytes(16).toString("hex");
  const canonical = [String(1), action, String(timestamp), nonce, payloadString].join("\n");
  const signature = createHmac("sha256", config.secret).update(canonical).digest("hex");

  const envelope = JSON.stringify({
    version: 1,
    action,
    timestamp,
    nonce,
    payload: payloadString,
    signature,
  });

  let response: Response;
  try {
    response = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
        Accept: "application/json",
      },
      body: envelope,
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "TimeoutError" || name === "AbortError") {
      throw new AppsScriptError(
        "UPSTREAM_TIMEOUT",
        "Сервис бронирования отвечает слишком долго.",
      );
    }
    throw new AppsScriptError("UPSTREAM_UNAVAILABLE", "Сервис бронирования недоступен.");
  }

  if (!response.ok) {
    throw new AppsScriptError("UPSTREAM_HTTP_ERROR", "Сервис бронирования вернул ошибку HTTP.");
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new AppsScriptError("UPSTREAM_UNAVAILABLE", "Не удалось прочитать ответ сервиса.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Сервис вернул некорректный JSON.");
  }

  if (!isRecord(parsed) || typeof parsed.success !== "boolean") {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ сервиса бронирования.");
  }

  if (!parsed.success) {
    const error = readErrorEnvelope(parsed);
    throw new AppsScriptError(error.code, error.message);
  }

  if (parsed.error !== null && parsed.error !== undefined) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ сервиса бронирования.");
  }

  return parsed.data;
}

export type ConfirmedBookingRecord = {
  bookingId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  totalPrice: number;
  status: "confirmed";
};

export async function requestAvailability(payload: AppsScriptPayloadMap["checkAvailability"]): Promise<{
  roomId: string;
  checkIn: string;
  checkOut: string;
  available: boolean;
}> {
  const data = await callAppsScript("checkAvailability", payload);

  if (
    !isRecord(data) ||
    typeof data.available !== "boolean" ||
    data.roomId !== payload.roomId ||
    data.checkIn !== payload.checkIn ||
    data.checkOut !== payload.checkOut
  ) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ проверки доступности.");
  }

  return {
    roomId: payload.roomId,
    checkIn: payload.checkIn,
    checkOut: payload.checkOut,
    available: data.available,
  };
}

export async function requestCreateBooking(
  payload: AppsScriptPayloadMap["createBooking"],
): Promise<ConfirmedBookingRecord> {
  const data = await callAppsScript("createBooking", payload);
  const booking = isRecord(data) ? data.booking : null;

  if (
    !isRecord(booking) ||
    typeof booking.bookingId !== "string" ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(booking.bookingId) ||
    booking.status !== "confirmed" ||
    booking.roomId !== payload.roomId ||
    booking.checkIn !== payload.checkIn ||
    booking.checkOut !== payload.checkOut ||
    booking.guestCount !== payload.guestCount ||
    booking.totalPrice !== payload.totalPrice
  ) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректное подтверждение бронирования.");
  }

  return {
    bookingId: booking.bookingId,
    roomId: payload.roomId,
    checkIn: payload.checkIn,
    checkOut: payload.checkOut,
    guestCount: payload.guestCount,
    totalPrice: payload.totalPrice,
    status: "confirmed",
  };
}

export async function requestListBookings(
  payload: AppsScriptPayloadMap["listBookings"],
): Promise<{ bookings: unknown[] }> {
  const data = await callAppsScript("listBookings", payload);

  if (!isRecord(data) || !Array.isArray(data.bookings)) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный список бронирований.");
  }

  return { bookings: data.bookings };
}

export async function requestUpdateBookingStatus(
  payload: AppsScriptPayloadMap["updateBookingStatus"],
): Promise<{ booking: Record<string, unknown> }> {
  const data = await callAppsScript("updateBookingStatus", payload);
  const booking = isRecord(data) ? data.booking : null;

  if (
    !isRecord(booking) ||
    typeof booking.bookingId !== "string" ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(booking.bookingId) ||
    booking.bookingId !== payload.bookingId ||
    booking.status !== payload.status ||
    (payload.adminNote !== undefined && booking.adminNote !== payload.adminNote)
  ) {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ обновления брони.");
  }

  return { booking };
}

export { isRecord as isAppsScriptRecord };
