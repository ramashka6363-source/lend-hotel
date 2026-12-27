import { AppsScriptError } from "@/lib/apps-script/client";
import { jsonError } from "@/lib/api/http";

export type BookingServiceContext = "availability" | "booking";

function logServiceFailure(context: BookingServiceContext, code: string): void {
  const safeCode = code.replace(/[^A-Z0-9_]/g, "").slice(0, 64) || "UNKNOWN";
  console.error(`[api/${context}] booking service failure`, { code: safeCode });
}

/** Преобразует ошибки серверного клиента Apps Script в безопасные публичные ответы. */
export function bookingServiceError(error: unknown, context: BookingServiceContext): Response {
  const isBooking = context === "booking";

  if (!(error instanceof AppsScriptError)) {
    logServiceFailure(context, "UNEXPECTED");
    return jsonError(500, {
      code: "INTERNAL_ERROR",
      message: isBooking
        ? "Внутренняя ошибка сервера. Бронь не подтверждена — попробуйте позже."
        : "Внутренняя ошибка сервера. Попробуйте позже.",
    });
  }

  const code = error.code;

  if (code === "DATES_UNAVAILABLE") {
    return jsonError(409, {
      code: "DATES_UNAVAILABLE",
      message: isBooking
        ? "Выбранные даты уже заняты. Бронь не создана — выберите другие даты или другой домик."
        : "Выбранные даты уже заняты. Выберите другие даты или другой домик.",
    });
  }

  if (code === "UPSTREAM_TIMEOUT") {
    logServiceFailure(context, code);
    return jsonError(504, {
      code: "SERVICE_TIMEOUT",
      message: isBooking
        ? "Сервис бронирования отвечает слишком долго. Бронь не подтверждена — попробуйте ещё раз."
        : "Сервис бронирования отвечает слишком долго. Попробуйте ещё раз.",
    });
  }

  if (code === "LOCK_TIMEOUT") {
    logServiceFailure(context, code);
    return jsonError(503, {
      code: "SERVICE_BUSY",
      message: isBooking
        ? "Сервис бронирования временно занят. Бронь не подтверждена — попробуйте ещё раз через несколько секунд."
        : "Сервис бронирования временно занят. Попробуйте ещё раз через несколько секунд.",
    });
  }

  if (code === "SERVICE_NOT_CONFIGURED" || code === "SHEET_NOT_CONFIGURED") {
    logServiceFailure(context, code);
    return jsonError(503, {
      code: "SERVICE_UNAVAILABLE",
      message: isBooking
        ? "Сервис бронирования временно недоступен. Бронь не подтверждена — попробуйте позже."
        : "Сервис бронирования временно недоступен. Попробуйте позже.",
    });
  }

  logServiceFailure(context, code);
  return jsonError(502, {
    code: "SERVICE_ERROR",
    message: isBooking
      ? "Не удалось сохранить бронь. Бронь не подтверждена — попробуйте позже."
      : "Не удалось проверить доступность. Попробуйте позже.",
  });
}
