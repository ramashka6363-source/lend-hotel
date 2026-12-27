import type { AutoThemeRule, ResolvedThemeConfig, ThemeMode } from "./shared";
import { resolveTimeZone } from "@/lib/timezone";

function readThemeMode(raw: string | undefined): ThemeMode {
  const normalized = raw?.trim().toUpperCase();

  if (normalized === "AUTO" || normalized === "NORMAL" || normalized === "NEW_YEAR") {
    return normalized;
  }

  if (normalized) {
    console.warn(
      `[theme] Неизвестное значение THEME_MODE="${raw}". Используется режим AUTO.`,
    );
  }

  return "AUTO";
}

function readOptionalDate(raw: string | undefined): Date | null {
  const value = raw?.trim();

  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function readAutoRule(timeZone: string): AutoThemeRule {
  const startRaw = process.env.NEW_YEAR_STARTS_AT;
  const endRaw = process.env.NEW_YEAR_ENDS_AT;
  const hasAnyBoundary = Boolean(startRaw?.trim() || endRaw?.trim());

  if (!hasAnyBoundary) {
    return { kind: "annual", timeZone };
  }

  const start = readOptionalDate(startRaw);
  const end = readOptionalDate(endRaw);

  if (!start || !end || start.getTime() >= end.getTime()) {
    console.warn(
      "[theme] Некорректные NEW_YEAR_STARTS_AT / NEW_YEAR_ENDS_AT. Используется сезон 1 декабря — 15 января по HOTEL_TIMEZONE.",
    );
    return { kind: "annual", timeZone };
  }

  return {
    kind: "range",
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
  };
}

/**
 * Конфигурация темы читается из серверных переменных окружения.
 * Меняется разработчиком через env с последующим деплоем; админка её не редактирует.
 */
export function getThemeConfig(): ResolvedThemeConfig {
  const mode = readThemeMode(process.env.THEME_MODE);

  if (mode === "NORMAL") {
    return {
      mode,
      forcedTheme: "normal",
      defaultTheme: "normal",
      autoRule: null,
    };
  }

  if (mode === "NEW_YEAR") {
    return {
      mode,
      forcedTheme: "new-year",
      defaultTheme: "new-year",
      autoRule: null,
    };
  }

  const timeZone = resolveTimeZone(process.env.HOTEL_TIMEZONE, "theme");
  const autoRule = readAutoRule(timeZone);

  // В AUTO текущую дату нельзя читать при статической генерации:
  // итоговую тему по дате и localStorage применяет inline-скрипт в <head>
  // до первой отрисовки. Серверный normal — безопасный стартовый fallback.
  return {
    mode: "AUTO",
    forcedTheme: null,
    defaultTheme: "normal",
    autoRule,
  };
}
