import { requestAvailability, requestCreateBooking } from "@/lib/apps-script/client";

import type { AvailabilityData, CreatedBookingData } from "./types";
import type { BookingRequest, StayQuoteInput } from "./validation";

export async function getStayAvailability(stay: StayQuoteInput): Promise<AvailabilityData> {
  const upstream = await requestAvailability({
    roomId: stay.room.id,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
  });

  return {
    roomId: stay.room.id,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    nights: stay.nights,
    pricePerNight: stay.pricePerNight,
    totalPrice: stay.totalPrice,
    available: upstream.available,
  };
}

export async function createBooking(booking: BookingRequest): Promise<CreatedBookingData> {
  const upstream = await requestCreateBooking({
    roomId: booking.room.id,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guestCount: booking.guestCount,
    guestName: booking.guestName,
    guestPhone: booking.guestPhone,
    guestEmail: booking.guestEmail,
    totalPrice: booking.totalPrice,
  });

  return {
    bookingId: upstream.bookingId,
    status: upstream.status,
    roomId: booking.room.id,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    nights: booking.nights,
    guestCount: booking.guestCount,
    pricePerNight: booking.pricePerNight,
    totalPrice: booking.totalPrice,
  };
}
