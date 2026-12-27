export type BookingField =
  | "roomId"
  | "checkIn"
  | "checkOut"
  | "guestCount"
  | "guestName"
  | "guestPhone"
  | "guestEmail"
  | "consent"
  | "form";

export type FieldErrors = Partial<Record<BookingField, string>>;

export type ApiErrorBody<Fields = FieldErrors> = {
  code: string;
  message: string;
  fields?: Fields;
};

export type ApiResponse<T, Fields = FieldErrors> =
  | { success: true; data: T }
  | { success: false; error: ApiErrorBody<Fields> };

/** Минимальные данные домика, нужные клиентской форме без передачи всего каталога. */
export type BookingRoomOption = {
  id: string;
  slug: string;
  name: string;
  typeName: string;
  pricePerNight: number;
  capacity: number;
};

export type AvailabilityData = {
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  pricePerNight: number;
  totalPrice: number;
  available: boolean;
};

export type CreatedBookingData = {
  bookingId: string;
  status: "confirmed";
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guestCount: number;
  pricePerNight: number;
  totalPrice: number;
};
