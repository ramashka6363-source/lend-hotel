import {
  AppsScriptError,
  requestListBookings,
  requestUpdateBookingStatus,
} from "@/lib/apps-script/client";

import { toAdminBooking } from "./booking-dto";
import type { AdminBooking, AdminCancelInput, AdminListFilters } from "./types";

export async function listAdminBookings(filters: AdminListFilters): Promise<AdminBooking[]> {
  const upstream = await requestListBookings({
    ...(filters.status !== undefined ? { status: filters.status } : {}),
    ...(filters.roomId !== undefined ? { roomId: filters.roomId } : {}),
  });

  const bookings: AdminBooking[] = [];
  for (const raw of upstream.bookings) {
    const booking = toAdminBooking(raw);
    if (!booking) {
      throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректные данные бронирования.");
    }
    bookings.push(booking);
  }

  return bookings;
}

export async function cancelAdminBooking(input: AdminCancelInput): Promise<AdminBooking> {
  const upstream = await requestUpdateBookingStatus({
    bookingId: input.bookingId,
    status: "cancelled",
    ...(input.adminNote !== undefined ? { adminNote: input.adminNote } : {}),
  });

  const booking = toAdminBooking(upstream.booking);
  if (!booking || booking.bookingId !== input.bookingId || booking.status !== "cancelled") {
    throw new AppsScriptError("UPSTREAM_INVALID_RESPONSE", "Некорректный ответ отмены брони.");
  }

  return booking;
}
