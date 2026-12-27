"use client";

import type { AdminBooking, AdminBookingsData, AdminCancelBookingData, AdminFieldErrors } from "@/lib/admin/types";

export type AdminApiResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      fields?: AdminFieldErrors;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function invalidResponse(status: number): AdminApiResult<never> {
  return {
    ok: false,
    status,
    code: "INVALID_RESPONSE",
    message: "Не удалось получить корректный ответ сервера. Попробуйте ещё раз.",
  };
}

export function redirectToAdminPage(path: "/admin" | "/admin/login"): void {
  // Полная навигация сбрасывает клиентское состояние и заново проверяет сессию на сервере.
  const url = new URL(path, window.location.origin);
  window.location.assign(url.toString());
}

export async function readAdminApiResponse<T>(response: Response): Promise<AdminApiResult<T>> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return invalidResponse(response.status);
  }

  if (!isRecord(payload) || typeof payload.success !== "boolean") {
    return invalidResponse(response.status);
  }

  if (payload.success) {
    return { ok: true, status: response.status, data: payload.data as T };
  }

  if (
    !isRecord(payload.error) ||
    typeof payload.error.code !== "string" ||
    typeof payload.error.message !== "string"
  ) {
    return invalidResponse(response.status);
  }

  let fields: AdminFieldErrors | undefined;
  if (isRecord(payload.error.fields)) {
    const collected: AdminFieldErrors = {};
    for (const [key, value] of Object.entries(payload.error.fields)) {
      if (typeof value === "string") {
        collected[key as keyof AdminFieldErrors] = value;
      }
    }
    if (Object.keys(collected).length > 0) {
      fields = collected;
    }
  }

  return {
    ok: false,
    status: response.status,
    code: payload.error.code,
    message: payload.error.message,
    ...(fields ? { fields } : {}),
  };
}

function isAdminBooking(value: unknown): value is AdminBooking {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.bookingId === "string" &&
    typeof value.createdAt === "string" &&
    typeof value.roomId === "string" &&
    typeof value.checkIn === "string" &&
    typeof value.checkOut === "string" &&
    typeof value.guestCount === "number" &&
    typeof value.guestName === "string" &&
    typeof value.guestPhone === "string" &&
    typeof value.guestEmail === "string" &&
    typeof value.totalPrice === "number" &&
    (value.status === "confirmed" || value.status === "cancelled") &&
    typeof value.adminNote === "string"
  );
}

export function isAdminBookingsData(value: unknown): value is AdminBookingsData {
  return isRecord(value) && Array.isArray(value.bookings) && value.bookings.every(isAdminBooking);
}

export function isAdminCancelBookingData(value: unknown): value is AdminCancelBookingData {
  return isRecord(value) && isAdminBooking(value.booking);
}
