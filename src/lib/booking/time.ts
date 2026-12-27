import { getTodayDateOnly } from "./date-only";
import { resolveTimeZone } from "@/lib/timezone";

/** Часовой пояс отеля из HOTEL_TIMEZONE с безопасным значением по умолчанию. */
export function getHotelTimeZone(): string {
  return resolveTimeZone(process.env.HOTEL_TIMEZONE, "booking");
}

export function getHotelToday(now: Date = new Date()): ReturnType<typeof getTodayDateOnly> {
  return getTodayDateOnly(getHotelTimeZone(), now);
}
