export const DEFAULT_TIME_ZONE = "Europe/Moscow";

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

/** Читает HOTEL_TIMEZONE и безопасно откатывается к часовому поясу по умолчанию. */
export function resolveTimeZone(raw: string | undefined, context = "time"): string {
  const candidate = raw?.trim() || DEFAULT_TIME_ZONE;

  if (!isValidTimeZone(candidate)) {
    console.warn(
      `[${context}] Некорректный HOTEL_TIMEZONE="${raw}". Используется ${DEFAULT_TIME_ZONE}.`,
    );
    return DEFAULT_TIME_ZONE;
  }

  return candidate;
}
