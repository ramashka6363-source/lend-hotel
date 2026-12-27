import { AppsScriptError } from "@/lib/apps-script/client";
import { jsonError } from "@/lib/api/http";

export type AdminServiceContext = "admin-bookings" | "admin-cancel";

function logAdminServiceFailure(context: AdminServiceContext, code: string): void {
  const safeCode = code.replace(/[^A-Z0-9_]/g, "").slice(0, 64) || "UNKNOWN";
  console.error(`[api/${context}] booking service failure`, { code: safeCode });
}

/** Преобразует ошибки Apps Script в безопасные ответы админ-API без PII. */
export function adminServiceError(error: unknown, context: AdminServiceContext): Response {
  if (!(error instanceof AppsScriptError)) {
    logAdminServiceFailure(context, "UNEXPECTED");
    return jsonError(500, {
      code: "INTERNAL_ERROR",
      message: "Внутренняя ошибка сервера. Попробуйте позже.",
    });
  }

  switch (error.code) {
    case "BOOKING_NOT_FOUND":
      return jsonError(404, {
        code: "BOOKING_NOT_FOUND",
        message: "Бронирование не найдено.",
      });

    case "DATES_UNAVAILABLE":
      return jsonError(409, {
        code: "DATES_UNAVAILABLE",
        message: "Нельзя изменить бронь: её даты уже заняты другой подтверждённой бронью.",
      });

    case "VALIDATION_ERROR":
      logAdminServiceFailure(context, error.code);
      return jsonError(400, {
        code: "VALIDATION_ERROR",
        message: "Проверьте корректность данных запроса.",
      });

    case "UPSTREAM_TIMEOUT":
      logAdminServiceFailure(context, error.code);
      return jsonError(504, {
        code: "SERVICE_TIMEOUT",
        message: "Сервис бронирования отвечает слишком долго. Попробуйте ещё раз.",
      });

    case "LOCK_TIMEOUT":
      logAdminServiceFailure(context, error.code);
      return jsonError(503, {
        code: "SERVICE_BUSY",
        message: "Сервис бронирования временно занят. Попробуйте ещё раз через несколько секунд.",
      });

    case "SERVICE_NOT_CONFIGURED":
    case "SHEET_NOT_CONFIGURED":
      logAdminServiceFailure(context, error.code);
      return jsonError(503, {
        code: "SERVICE_UNAVAILABLE",
        message: "Сервис бронирования временно недоступен. Попробуйте позже.",
      });

    default:
      logAdminServiceFailure(context, error.code);
      return jsonError(502, {
        code: "SERVICE_ERROR",
        message: "Не удалось выполнить операцию с бронью. Попробуйте позже.",
      });
  }
}
