export const THEME_MODES = ["AUTO", "NORMAL", "NEW_YEAR"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

export type ThemeName = "normal" | "new-year";

/** Ключ localStorage для выбора посетителя в режиме AUTO. */
export const THEME_STORAGE_KEY = "forest-hotel-theme";

export type AutoThemeRule =
  | {
      kind: "range";
      startsAt: string;
      endsAt: string;
    }
  | {
      kind: "annual";
      timeZone: string;
    };

export type ResolvedThemeConfig = {
  mode: ThemeMode;
  /** Принудительная тема для NORMAL / NEW_YEAR; null в AUTO. */
  forcedTheme: ThemeName | null;
  /**
   * Тема для серверной отрисовки и гидратации.
   * В принудительных режимах — точная тема; в AUTO — стартовый fallback,
   * который inline-скрипт в <head> заменяет темой по дате/localStorage до первой отрисовки.
   */
  defaultTheme: ThemeName;
  /** Правило AUTO; null в принудительных режимах. */
  autoRule: AutoThemeRule | null;
};

export function isThemeName(value: unknown): value is ThemeName {
  return value === "normal" || value === "new-year";
}

function getZonedMonthAndDay(date: Date, timeZone: string): { month: number; day: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);

    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);

    if (!Number.isInteger(month) || !Number.isInteger(day)) {
      return null;
    }

    return { month, day };
  } catch {
    return null;
  }
}

/**
 * Определяет тему для режима AUTO.
 * Явный диапазон из env трактуется как полуинтервал [startsAt, endsAt).
 * Fallback — повторяющийся сезон: 1 декабря 00:00 — 15 января 00:00
 * по часовому поясу отеля.
 */
export function resolveAutoTheme(rule: AutoThemeRule, now: Date = new Date()): ThemeName {
  if (rule.kind === "range") {
    const start = Date.parse(rule.startsAt);
    const end = Date.parse(rule.endsAt);
    const current = now.getTime();

    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
      return "normal";
    }

    return current >= start && current < end ? "new-year" : "normal";
  }

  const zoned = getZonedMonthAndDay(now, rule.timeZone);

  if (!zoned) {
    return "normal";
  }

  const isNewYearSeason = zoned.month === 12 || (zoned.month === 1 && zoned.day < 15);

  return isNewYearSeason ? "new-year" : "normal";
}
