export const ADMIN_BOOKING_STATUSES = ["confirmed", "cancelled"] as const;

export type AdminBookingStatus = (typeof ADMIN_BOOKING_STATUSES)[number];

export type AdminField =
  | "login"
  | "password"
  | "bookingId"
  | "adminNote"
  | "status"
  | "roomId"
  | "form";

export type AdminFieldErrors = Partial<Record<AdminField, string>>;

/** Безопасный DTO брони для защищённой админ-панели. */
export type AdminBooking = {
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
  status: AdminBookingStatus;
  adminNote: string;
};

export type AdminListFilters = {
  status?: AdminBookingStatus;
  roomId?: string;
};

export type AdminCancelInput = {
  bookingId: string;
  adminNote?: string;
};

export type AdminLoginInput = {
  login: string;
  password: string;
};

export type AdminBookingsData = {
  bookings: AdminBooking[];
};

export type AdminCancelBookingData = {
  booking: AdminBooking;
};

export type AdminLoginData = {
  authenticated: true;
  expiresAt: string;
};

export type AdminLogoutData = {
  loggedOut: true;
};
