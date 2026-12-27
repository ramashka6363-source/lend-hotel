const MS_PER_DAY = 86_400_000;

export type DateOnly = {
  /** Строгий формат ГГГГ-ММ-ДД. */
  iso: string;
  /** Номер дня от эпохи Unix для сравнения интервалов без часовых поясов. */
  epochDay: number;
};

/**
 * Строгий разбор даты без времени: 2026-02-31 отклоняется, а не превращается
 * в март. Допустимый диапазон лет согласован с Apps Script.
 */
export function parseDateOnly(value: unknown): DateOnly | null {
  if (typeof value !== "string") {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcMillis = Date.UTC(year, month - 1, day);
  const date = new Date(utcMillis);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return {
    iso: `${match[1]}-${match[2]}-${match[3]}`,
    epochDay: Math.floor(utcMillis / MS_PER_DAY),
  };
}

/** Текущая календарная дата в заданном часовом поясе (IANA). */
export function getTodayDateOnly(timeZone: string, now: Date = new Date()): DateOnly {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const readPart = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? "";

  const year = Number(readPart("year"));
  const month = Number(readPart("month"));
  const day = Number(readPart("day"));
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const parsed = parseDateOnly(iso);

  if (!parsed) {
    throw new Error("Не удалось определить текущую дату в часовом поясе отеля.");
  }

  return parsed;
}

/** Прибавляет дни к дате ГГГГ-ММ-ДД. Для некорректной даты возвращает пустую строку. */
export function addDaysToIso(iso: string, days: number): string {
  const parsed = parseDateOnly(iso);
  if (!parsed) {
    return "";
  }

  return new Date((parsed.epochDay + days) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Количество ночей между заездом и выездом: [checkIn, checkOut). */
export function countNights(checkIn: DateOnly, checkOut: DateOnly): number {
  return checkOut.epochDay - checkIn.epochDay;
}
