const priceFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = dateTimeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    });
    dateTimeFormatters.set(timeZone, formatter);
  }
  return formatter;
}

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}

export function pluralizeRu(
  count: number,
  forms: readonly [one: string, few: string, many: string],
): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return forms[0];
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return forms[1];
  }

  return forms[2];
}

export function formatBedrooms(count: number): string {
  return `${count} ${pluralizeRu(count, ["спальня", "спальни", "спален"])}`;
}

export function formatRoomCount(count: number): string {
  return `${count} ${pluralizeRu(count, ["домик", "домика", "домиков"])}`;
}

export function formatNights(count: number): string {
  return `${count} ${pluralizeRu(count, ["ночь", "ночи", "ночей"])}`;
}

/** Форматирует календарную дату ГГГГ-ММ-ДД без сдвига часовым поясом. */
export function formatDateOnly(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return iso;
  }

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

/** Форматирует ISO-момент времени (например, createdAt) в часовом поясе отеля. */
export function formatDateTime(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  try {
    return getDateTimeFormatter(timeZone).format(date);
  } catch {
    return date.toISOString();
  }
}
