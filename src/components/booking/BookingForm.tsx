"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { CheckCircleIcon } from "@/components/ui/icons";
import { addDaysToIso, getTodayDateOnly, parseDateOnly } from "@/lib/booking/date-only";
import type {
  ApiResponse,
  AvailabilityData,
  BookingField,
  BookingRoomOption,
  CreatedBookingData,
  FieldErrors,
} from "@/lib/booking/types";
import {
  validateGuestCount,
  validateGuestEmail,
  validateGuestName,
  validateGuestPhone,
  validateStayDates,
} from "@/lib/booking/validators";
import { formatDateOnly, formatNights, formatPrice } from "@/lib/format";

type BookingFormProps = {
  roomOptions: BookingRoomOption[];
  hotelTimeZone: string;
};

type QuoteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: AvailabilityData }
  | { status: "error"; message: string };

const FIELD_KEYS: readonly BookingField[] = [
  "roomId",
  "checkIn",
  "checkOut",
  "guestCount",
  "guestName",
  "guestPhone",
  "guestEmail",
  "consent",
  "form",
];

const DEFAULT_GUEST_COUNT = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getErrorName(error: unknown): string {
  if (isRecord(error) && typeof error.name === "string") {
    return error.name;
  }
  return "";
}

function readFieldErrors(value: unknown): FieldErrors | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const result: FieldErrors = {};
  let hasErrors = false;

  for (const key of FIELD_KEYS) {
    if (typeof value[key] === "string") {
      result[key] = value[key];
      hasErrors = true;
    }
  }

  return hasErrors ? result : undefined;
}

async function readApiResponse<T>(response: Response): Promise<ApiResponse<T> | null> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return null;
  }

  if (!isRecord(payload) || typeof payload.success !== "boolean") {
    return null;
  }

  if (payload.success) {
    return { success: true, data: payload.data as T };
  }

  if (
    !isRecord(payload.error) ||
    typeof payload.error.code !== "string" ||
    typeof payload.error.message !== "string"
  ) {
    return null;
  }

  const errorFields = readFieldErrors(payload.error.fields);

  return {
    success: false,
    error: {
      code: payload.error.code,
      message: payload.error.message,
      ...(errorFields ? { fields: errorFields } : {}),
    },
  };
}

function isAvailabilityData(value: unknown): value is AvailabilityData {
  return (
    isRecord(value) &&
    typeof value.roomId === "string" &&
    typeof value.checkIn === "string" &&
    typeof value.checkOut === "string" &&
    typeof value.nights === "number" &&
    Number.isInteger(value.nights) &&
    typeof value.pricePerNight === "number" &&
    typeof value.totalPrice === "number" &&
    typeof value.available === "boolean"
  );
}

function isCreatedBookingData(value: unknown): value is CreatedBookingData {
  return (
    isRecord(value) &&
    typeof value.bookingId === "string" &&
    value.bookingId.length > 0 &&
    value.status === "confirmed" &&
    typeof value.roomId === "string" &&
    typeof value.checkIn === "string" &&
    typeof value.checkOut === "string" &&
    typeof value.nights === "number" &&
    Number.isInteger(value.nights) &&
    typeof value.guestCount === "number" &&
    Number.isInteger(value.guestCount) &&
    typeof value.pricePerNight === "number" &&
    typeof value.totalPrice === "number"
  );
}

export function BookingFormSkeleton() {
  return (
    <Card className="scroll-mt-24">
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="flex items-center gap-3 text-sm text-ink-muted">
          <Spinner className="size-4" />
          Загружаем форму бронирования…
        </p>
        <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
          <div className="h-4 w-36 rounded-full bg-surface-muted" />
          <div className="h-10 w-2/3 rounded-field bg-surface-muted" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-20 rounded-2xl bg-surface-muted" />
            <div className="h-20 rounded-2xl bg-surface-muted" />
          </div>
          <div className="h-11 w-52 rounded-full bg-surface-muted" />
        </div>
      </div>
    </Card>
  );
}

export function BookingForm({ roomOptions, hotelTimeZone }: BookingFormProps) {
  const searchParams = useSearchParams();
  const initialRoomId =
    roomOptions.find((room) => room.slug === searchParams.get("room"))?.id ?? "";
  const initialRoom = roomOptions.find((room) => room.id === initialRoomId);

  const [today] = useState(() => getTodayDateOnly(hotelTimeZone).iso);
  const [roomId, setRoomId] = useState(initialRoomId);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestCount, setGuestCount] = useState(() =>
    initialRoom ? Math.min(DEFAULT_GUEST_COUNT, initialRoom.capacity) : DEFAULT_GUEST_COUNT,
  );
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteState>({ status: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<CreatedBookingData | null>(null);

  const availabilityRequestRef = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  const selectedRoom = roomOptions.find((room) => room.id === roomId);
  const maxCapacity = Math.max(...roomOptions.map((room) => room.capacity), 1);
  const maxGuests = selectedRoom?.capacity ?? maxCapacity;
  const todayEpochDay = parseDateOnly(today)?.epochDay ?? 0;
  const checkoutMin = checkIn
    ? addDaysToIso(checkIn, 1) || today
    : addDaysToIso(today, 1) || today;
  const isUnavailable = quote.status === "success" && !quote.data.available;

  function clearFieldError(field: BookingField) {
    setFieldErrors((previous) => {
      if (!(field in previous)) {
        return previous;
      }
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function invalidateQuote() {
    availabilityRequestRef.current += 1;
    setQuote({ status: "idle" });
  }

  function focusFirstInvalidField() {
    window.requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  }

  function collectStayErrors(): FieldErrors {
    const errors: FieldErrors = {};

    if (!selectedRoom) {
      errors.roomId = "Выберите домик из каталога.";
    }

    const dates = validateStayDates(checkIn, checkOut, todayEpochDay);
    return { ...errors, ...dates.errors };
  }

  function handleRoomChange(nextRoomId: string) {
    setRoomId(nextRoomId);
    clearFieldError("roomId");
    const room = roomOptions.find((item) => item.id === nextRoomId);
    if (room && guestCount > room.capacity) {
      setGuestCount(room.capacity);
      clearFieldError("guestCount");
    }
    setGeneralError(null);
    invalidateQuote();
  }

  function handleCheckInChange(nextCheckIn: string) {
    setCheckIn(nextCheckIn);
    clearFieldError("checkIn");
    clearFieldError("checkOut");

    const parsedNext = parseDateOnly(nextCheckIn);
    const parsedOut = parseDateOnly(checkOut);
    if (parsedNext && parsedOut && parsedOut.epochDay <= parsedNext.epochDay) {
      const nextOut = addDaysToIso(nextCheckIn, 1);
      if (nextOut) {
        setCheckOut(nextOut);
      }
    }

    setGeneralError(null);
    invalidateQuote();
  }

  function handleCheckOutChange(nextCheckOut: string) {
    setCheckOut(nextCheckOut);
    clearFieldError("checkOut");
    setGeneralError(null);
    invalidateQuote();
  }

  async function handleCheckAvailability() {
    setGeneralError(null);

    const stayErrors = collectStayErrors();
    if (Object.keys(stayErrors).length > 0) {
      setFieldErrors((previous) => ({ ...previous, ...stayErrors }));
      setQuote({ status: "idle" });
      focusFirstInvalidField();
      return;
    }

    const requestId = ++availabilityRequestRef.current;
    setQuote({ status: "loading" });

    try {
      const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, checkIn, checkOut }),
        signal: AbortSignal.timeout(20_000),
      });
      const payload = await readApiResponse<AvailabilityData>(response);

      if (availabilityRequestRef.current !== requestId) {
        return;
      }

      if (!payload) {
        setQuote({
          status: "error",
          message: "Сервер вернул некорректный ответ. Попробуйте проверить доступность ещё раз.",
        });
        return;
      }

      if (!payload.success) {
        setQuote({ status: "error", message: payload.error.message });
        return;
      }

      if (!isAvailabilityData(payload.data)) {
        setQuote({
          status: "error",
          message: "Сервер вернул неполные данные о доступности. Попробуйте ещё раз.",
        });
        return;
      }

      setQuote({ status: "success", data: payload.data });
    } catch (error) {
      if (availabilityRequestRef.current !== requestId) {
        return;
      }
      setQuote({
        status: "error",
        message:
          getErrorName(error) === "TimeoutError" || getErrorName(error) === "AbortError"
            ? "Сервер не ответил вовремя. Попробуйте проверить доступность ещё раз."
            : "Не удалось связаться с сервером. Проверьте соединение и попробуйте ещё раз.",
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setGeneralError(null);

    const errors: FieldErrors = { ...collectStayErrors() };

    const count = validateGuestCount(guestCount, selectedRoom?.capacity ?? maxCapacity);
    if (!count.ok) {
      errors.guestCount = count.error;
    }

    const name = validateGuestName(guestName);
    if (!name.ok) {
      errors.guestName = name.error;
    }

    const phone = validateGuestPhone(guestPhone);
    if (!phone.ok) {
      errors.guestPhone = phone.error;
    }

    const email = validateGuestEmail(guestEmail);
    if (!email.ok) {
      errors.guestEmail = email.error;
    }

    if (!consent) {
      errors.consent = "Нужно согласие на обработку персональных данных.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstInvalidField();
      return;
    }

    if (!selectedRoom || !count.ok || !name.ok || !phone.ok || !email.ok) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          checkIn,
          checkOut,
          guestCount: count.value,
          guestName: name.value,
          guestPhone: phone.value,
          guestEmail: email.value,
          consent,
          website,
        }),
        signal: AbortSignal.timeout(25_000),
      });
      const payload = await readApiResponse<CreatedBookingData>(response);

      if (!payload) {
        setGeneralError(
          "Сервер вернул некорректный ответ. Бронь не считается подтверждённой — попробуйте позже.",
        );
        return;
      }

      if (!payload.success) {
        if (payload.error.fields) {
          setFieldErrors(payload.error.fields);
          focusFirstInvalidField();
        }
        setGeneralError(payload.error.message);
        if (payload.error.code === "DATES_UNAVAILABLE") {
          invalidateQuote();
        }
        return;
      }

      if (!isCreatedBookingData(payload.data)) {
        setGeneralError(
          "Не удалось получить корректное подтверждение брони. Не отправляйте форму повторно — попробуйте проверить бронь позже.",
        );
        return;
      }

      availabilityRequestRef.current += 1;
      setQuote({ status: "idle" });
      setConfirmed(payload.data);
    } catch (error) {
      setGeneralError(
        getErrorName(error) === "TimeoutError" || getErrorName(error) === "AbortError"
          ? "Сервер не ответил вовремя. Бронь не подтверждена — проверьте соединение и попробуйте ещё раз."
          : "Не удалось связаться с сервером. Бронь не подтверждена — проверьте соединение и попробуйте ещё раз.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setConfirmed(null);
    setCheckIn("");
    setCheckOut("");
    setGuestName("");
    setGuestPhone("");
    setGuestEmail("");
    setConsent(false);
    setGuestCount(
      selectedRoom ? Math.min(DEFAULT_GUEST_COUNT, selectedRoom.capacity) : DEFAULT_GUEST_COUNT,
    );
    setWebsite("");
    setFieldErrors({});
    setGeneralError(null);
    invalidateQuote();
  }

  if (confirmed) {
    const confirmedRoom = roomOptions.find((room) => room.id === confirmed.roomId);

    return (
      <Card className="scroll-mt-24">
        <div className="space-y-6">
          <Alert variant="success" title="Бронирование подтверждено">
            Бронь сохранена в Google Sheets. Номер брони —{" "}
            <strong className="font-semibold text-ink">{confirmed.bookingId}</strong>.
          </Alert>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
              Подтверждение
            </p>
            <h2 className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              Домик забронирован
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Бронь действует на выбранные даты. Онлайн-оплата на сайте не проводится — сохраните
              номер брони.
            </p>
          </div>

          <dl className="grid gap-x-8 gap-y-4 border-y border-line/70 py-6 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Номер брони</dt>
              <dd className="mt-1 break-all font-mono text-base font-semibold text-ink">
                {confirmed.bookingId}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Статус</dt>
              <dd className="mt-1 font-medium text-success">Подтверждена</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Домик</dt>
              <dd className="mt-1 font-medium text-ink">
                {confirmedRoom?.name ?? "Выбранный домик"}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Гостей</dt>
              <dd className="mt-1 font-medium text-ink">{confirmed.guestCount}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Даты проживания</dt>
              <dd className="mt-1 font-medium text-ink">
                {formatDateOnly(confirmed.checkIn)} — {formatDateOnly(confirmed.checkOut)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Стоимость</dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-pine-dark">
                {formatPrice(confirmed.totalPrice)}
              </dd>
            </div>
          </dl>

          <p className="text-sm leading-relaxed text-ink-muted">
            {formatNights(confirmed.nights)} · {formatPrice(confirmed.pricePerNight)} за сутки.
            Стоимость рассчитана сервером по данным каталога.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button type="button" size="lg" onClick={handleReset}>
              Забронировать ещё один домик
            </Button>
            <ButtonLink href="/rooms" variant="secondary" size="lg">
              В каталог домиков
            </ButtonLink>
          </div>
        </div>
      </Card>
    );
  }

  const guestOptions = Array.from({ length: maxGuests }, (_, index) => index + 1);

  return (
    <Card className="relative scroll-mt-24">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
          Форма бронирования
        </p>
        <h2
          id="booking-form-heading"
          className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl"
        >
          Выберите домик и даты
        </h2>
        <p className="text-sm leading-relaxed text-ink-muted">
          Доступность и стоимость проверяет сервер. Подтверждение появится только после успешной
          записи в Google Sheets.
        </p>
      </div>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="booking-form-heading"
        aria-busy={submitting}
        className="mt-7 space-y-6"
      >
        {generalError ? (
          <Alert variant="error" title="Бронь не подтверждена">
            <p>{generalError}</p>
          </Alert>
        ) : null}

        <fieldset disabled={submitting} className="min-w-0 space-y-6 border-0 p-0">
          <legend className="sr-only">Параметры проживания и контакты гостя</legend>

          <Field id="booking-room" label="Домик" required error={fieldErrors.roomId}>
            <Select
              value={roomId}
              onChange={(event) => handleRoomChange(event.target.value)}
              autoComplete="off"
            >
              <option value="">Выберите домик из каталога</option>
              {roomOptions.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name} — {formatPrice(room.pricePerNight)}/сутки, до {room.capacity} гостей
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="booking-check-in" label="Дата заезда" required error={fieldErrors.checkIn}>
              <Input
                type="date"
                value={checkIn}
                onChange={(event) => handleCheckInChange(event.target.value)}
                min={today}
                max="2100-12-31"
                autoComplete="off"
              />
            </Field>

            <Field id="booking-check-out" label="Дата выезда" required error={fieldErrors.checkOut}>
              <Input
                type="date"
                value={checkOut}
                onChange={(event) => handleCheckOutChange(event.target.value)}
                min={checkoutMin}
                max="2100-12-31"
                autoComplete="off"
              />
            </Field>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="secondary"
                onClick={handleCheckAvailability}
                disabled={quote.status === "loading"}
              >
                {quote.status === "loading" ? (
                  <>
                    <Spinner className="size-4" />
                    Проверяем…
                  </>
                ) : (
                  "Проверить доступность и стоимость"
                )}
              </Button>
              <p className="text-xs leading-relaxed text-ink-muted">
                Проверка не создаёт бронь. Стоимость считает сервер по ценам каталога.
              </p>
            </div>

            <div aria-live="polite" aria-atomic="true" className="space-y-3">
              {quote.status === "loading" ? (
                <p className="text-sm text-ink-muted">
                  Проверяем доступность и считаем стоимость…
                </p>
              ) : null}

              {quote.status === "error" ? (
                <Alert variant="error" title="Не удалось проверить доступность">
                  {quote.message}
                </Alert>
              ) : null}

              {quote.status === "success" && quote.data.available ? (
                <div className="rounded-2xl border border-success/25 bg-success-soft/70 p-4 sm:p-5">
                  <p className="flex items-center gap-2 font-semibold text-success">
                    <CheckCircleIcon className="size-5 shrink-0" />
                    Даты свободны
                  </p>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                      <dt className="text-ink-muted">Проживание</dt>
                      <dd className="text-ink">
                        {formatNights(quote.data.nights)} × {formatPrice(quote.data.pricePerNight)}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-success/20 pt-2">
                      <dt className="font-medium text-ink">Итого за проживание</dt>
                      <dd className="font-display text-2xl font-semibold text-pine-dark">
                        {formatPrice(quote.data.totalPrice)}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              {quote.status === "success" && !quote.data.available ? (
                <Alert variant="warning" title="Даты заняты">
                  Для этого домика уже есть подтверждённая бронь на часть выбранных дат. Выберите
                  другие даты или другой домик.
                </Alert>
              ) : null}
            </div>
          </div>

          <div className="sm:max-w-xs">
            <Field
              id="booking-guests"
              label="Количество гостей"
              required
              error={fieldErrors.guestCount}
              hint={
                selectedRoom
                  ? `Вместимость домика — до ${selectedRoom.capacity} гостей.`
                  : "Сначала выберите домик — вместимость зависит от него."
              }
            >
              <Select
                value={String(guestCount)}
                onChange={(event) => {
                  setGuestCount(Number(event.target.value));
                  clearFieldError("guestCount");
                }}
              >
                {guestOptions.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Имя и фамилия" required error={fieldErrors.guestName}>
              <Input
                value={guestName}
                onChange={(event) => {
                  setGuestName(event.target.value);
                  clearFieldError("guestName");
                }}
                autoComplete="name"
                placeholder="Анна Иванова"
                maxLength={200}
              />
            </Field>

            <Field label="Телефон" required error={fieldErrors.guestPhone}>
              <Input
                type="tel"
                value={guestPhone}
                onChange={(event) => {
                  setGuestPhone(event.target.value);
                  clearFieldError("guestPhone");
                }}
                autoComplete="tel"
                inputMode="tel"
                placeholder="+7 900 000-00-00"
                maxLength={30}
              />
            </Field>
          </div>

          <Field
            label="Email"
            required
            error={fieldErrors.guestEmail}
            hint="Используется только для обработки этой брони."
          >
            <Input
              type="email"
              value={guestEmail}
              onChange={(event) => {
                setGuestEmail(event.target.value);
                clearFieldError("guestEmail");
              }}
              autoComplete="email"
              inputMode="email"
              placeholder="name@example.com"
              maxLength={254}
            />
          </Field>

          <Checkbox
            id="booking-consent"
            checked={consent}
            onChange={(event) => {
              setConsent(event.target.checked);
              clearFieldError("consent");
            }}
            error={fieldErrors.consent}
            required
            label={
              <>
                Согласен(на) на обработку персональных данных для оформления брони
                <span aria-hidden="true" className="text-clay">
                  {" "}
                  *
                </span>
              </>
            }
            hint={
              <>
                Подробнее — в{" "}
                <Link
                  href="/privacy"
                  className="font-medium text-pine underline decoration-pine/40 underline-offset-2 transition-colors hover:text-pine-dark focus-visible:outline-pine"
                >
                  политике конфиденциальности
                </Link>
                .
              </>
            }
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[10000px] top-auto h-px w-px overflow-hidden opacity-0"
          >
            <label htmlFor="booking-website">Сайт</label>
            <input
              id="booking-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </div>
        </fieldset>

        <div className="space-y-3 border-t border-line/70 pt-6">
          <Button type="submit" size="lg" fullWidth disabled={submitting || isUnavailable}>
            {submitting ? (
              <>
                <Spinner className="size-4" />
                Оформляем бронь…
              </>
            ) : (
              "Подтвердить бронирование"
            )}
          </Button>
          <p className="text-center text-xs leading-relaxed text-ink-muted">
            Онлайн-оплата не проводится. Бронь подтверждается только после успешного сохранения в
            Google Sheets.
          </p>
        </div>
      </form>
    </Card>
  );
}
