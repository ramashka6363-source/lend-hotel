import { getRoomById } from "@/data/rooms";

import {
  ADMIN_BOOKING_STATUSES,
  type AdminBookingStatus,
  type AdminCancelInput,
  type AdminFieldErrors,
  type AdminListFilters,
  type AdminLoginInput,
} from "./types";

const MAX_LOGIN_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 256;
const MAX_BOOKING_ID_LENGTH = 64;
const MAX_ADMIN_NOTE_LENGTH = 1_000;
const BOOKING_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001F\u007F]/;
const NOTE_CONTROL_CHARS_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export type AdminParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; fields: AdminFieldErrors };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isAdminBookingStatus(value: unknown): value is AdminBookingStatus {
  return (
    typeof value === "string" &&
    (ADMIN_BOOKING_STATUSES as readonly string[]).includes(value)
  );
}

export function parseAdminLoginInput(value: unknown): AdminParseResult<AdminLoginInput> {
  if (!isRecord(value)) {
    return { ok: false, fields: { form: "Некорректный формат запроса." } };
  }

  const fields: AdminFieldErrors = {};

  const loginRaw = value.login;
  let login = "";
  if (typeof loginRaw !== "string" || loginRaw.trim() === "") {
    fields.login = "Укажите логин администратора.";
  } else {
    login = loginRaw.trim();
    if (login.length > MAX_LOGIN_LENGTH) {
      fields.login = `Логин не должен превышать ${MAX_LOGIN_LENGTH} символа.`;
    } else if (CONTROL_CHARS_PATTERN.test(login)) {
      fields.login = "Логин содержит недопустимые символы.";
    }
  }

  const passwordRaw = value.password;
  let password = "";
  if (typeof passwordRaw !== "string" || passwordRaw === "") {
    fields.password = "Укажите пароль администратора.";
  } else if (passwordRaw.length > MAX_PASSWORD_LENGTH) {
    fields.password = `Пароль не должен превышать ${MAX_PASSWORD_LENGTH} символов.`;
  } else {
    password = passwordRaw;
  }

  if (Object.keys(fields).length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: { login, password } };
}

export function parseAdminListFilters(
  searchParams: URLSearchParams,
): AdminParseResult<AdminListFilters> {
  const fields: AdminFieldErrors = {};
  const filters: AdminListFilters = {};

  const statusRaw = searchParams.get("status");
  if (statusRaw !== null && statusRaw.trim() !== "") {
    const status = statusRaw.trim();
    if (isAdminBookingStatus(status)) {
      filters.status = status;
    } else {
      fields.status = "Недопустимый статус фильтра.";
    }
  }

  const roomIdRaw = searchParams.get("roomId");
  if (roomIdRaw !== null && roomIdRaw.trim() !== "") {
    const roomId = roomIdRaw.trim();
    if (roomId.length > 100 || !getRoomById(roomId)) {
      fields.roomId = "Выберите домик из каталога.";
    } else {
      filters.roomId = roomId;
    }
  }

  if (Object.keys(fields).length > 0) {
    return { ok: false, fields };
  }

  return { ok: true, value: filters };
}

export function parseAdminCancelInput(value: unknown): AdminParseResult<AdminCancelInput> {
  if (!isRecord(value)) {
    return { ok: false, fields: { form: "Некорректный формат запроса." } };
  }

  const fields: AdminFieldErrors = {};
  let bookingId = "";

  if (typeof value.bookingId !== "string" || value.bookingId.trim() === "") {
    fields.bookingId = "Укажите идентификатор брони.";
  } else {
    bookingId = value.bookingId.trim();
    if (
      bookingId.length > MAX_BOOKING_ID_LENGTH ||
      !BOOKING_ID_PATTERN.test(bookingId)
    ) {
      fields.bookingId = "Некорректный идентификатор брони.";
    }
  }

  let adminNote: string | undefined;
  if (Object.prototype.hasOwnProperty.call(value, "adminNote") && value.adminNote !== undefined) {
    if (typeof value.adminNote !== "string") {
      fields.adminNote = "Заметка администратора должна быть строкой.";
    } else {
      const normalized = value.adminNote.replace(/\r\n?/g, "\n").trim();
      if (normalized.length > MAX_ADMIN_NOTE_LENGTH) {
        fields.adminNote = `Заметка не должна превышать ${MAX_ADMIN_NOTE_LENGTH} символов.`;
      } else if (NOTE_CONTROL_CHARS_PATTERN.test(normalized)) {
        fields.adminNote = "Заметка содержит недопустимые символы.";
      } else if (normalized !== "") {
        adminNote = normalized;
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    return { ok: false, fields };
  }

  return {
    ok: true,
    value: {
      bookingId,
      ...(adminNote !== undefined ? { adminNote } : {}),
    },
  };
}
