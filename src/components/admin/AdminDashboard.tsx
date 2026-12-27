"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import type {
  AdminBooking,
  AdminBookingStatus,
  AdminBookingsData,
  AdminCancelBookingData,
  AdminFieldErrors,
  AdminLogoutData,
} from "@/lib/admin/types";
import { countNights, parseDateOnly } from "@/lib/booking/date-only";
import { cn } from "@/lib/cn";
import {
  formatDateOnly,
  formatDateTime,
  formatNights,
  formatPrice,
  pluralizeRu,
} from "@/lib/format";

import {
  isAdminBookingsData,
  isAdminCancelBookingData,
  readAdminApiResponse,
  redirectToAdminPage,
} from "./api";
import { AdminBookingListSkeleton } from "./AdminSkeleton";

export type AdminRoomOption = {
  id: string;
  name: string;
  typeName: string;
};

type AdminDashboardProps = {
  roomOptions: AdminRoomOption[];
  hotelTimeZone: string;
};

type FilterKey = string;

type LoadedBookings = {
  key: FilterKey;
  bookings: AdminBooking[];
};

type LoadedError = {
  key: FilterKey;
  message: string;
};

type BookingsOutcome =
  | { ok: true; bookings: AdminBooking[] }
  | { ok: false; kind: "unauthorized" }
  | { ok: false; kind: "error"; message: string };

const STATUS_LABELS: Record<AdminBookingStatus, string> = {
  confirmed: "Подтверждена",
  cancelled: "Отменена",
};

const BOOKING_FORMS = ["бронь", "брони", "броней"] as const;

function makeFilterKey(statusFilter: "" | AdminBookingStatus, roomFilter: string): FilterKey {
  return `${statusFilter}\u0000${roomFilter}`;
}

async function requestAdminBookings(
  statusFilter: "" | AdminBookingStatus,
  roomFilter: string,
): Promise<BookingsOutcome> {
  const params = new URLSearchParams();
  if (statusFilter) {
    params.set("status", statusFilter);
  }
  if (roomFilter) {
    params.set("roomId", roomFilter);
  }
  const query = params.toString();

  try {
    const response = await fetch(`/api/admin/bookings${query ? `?${query}` : ""}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
    });

    if (response.status === 401) {
      return { ok: false, kind: "unauthorized" };
    }

    const result = await readAdminApiResponse<AdminBookingsData>(response);
    if (!result.ok) {
      return { ok: false, kind: "error", message: result.message };
    }

    if (!isAdminBookingsData(result.data)) {
      return {
        ok: false,
        kind: "error",
        message: "Сервер вернул неожиданный формат списка броней. Попробуйте обновить страницу.",
      };
    }

    return { ok: true, bookings: result.data.bookings };
  } catch {
    return {
      ok: false,
      kind: "error",
      message: "Не удалось загрузить бронирования. Проверьте соединение и попробуйте ещё раз.",
    };
  }
}

export function AdminDashboard({ roomOptions, hotelTimeZone }: AdminDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<"" | AdminBookingStatus>("");
  const [roomFilter, setRoomFilter] = useState("");
  const [loaded, setLoaded] = useState<LoadedBookings | null>(null);
  const [loadError, setLoadError] = useState<LoadedError | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);
  const [cancelNote, setCancelNote] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelFieldErrors, setCancelFieldErrors] = useState<AdminFieldErrors>({});
  const [cancelling, setCancelling] = useState(false);

  const requestSeqRef = useRef(0);

  const roomNameById = useMemo(
    () => new Map(roomOptions.map((room) => [room.id, room.name])),
    [roomOptions],
  );
  const hasFilters = statusFilter !== "" || roomFilter !== "";
  const filterKey = makeFilterKey(statusFilter, roomFilter);
  const bookings = loaded?.key === filterKey ? loaded.bookings : null;
  const currentLoadError = loadError?.key === filterKey ? loadError.message : null;
  const loading = bookings === null && currentLoadError === null;

  useEffect(() => {
    const key = makeFilterKey(statusFilter, roomFilter);
    const requestId = ++requestSeqRef.current;

    async function load() {
      const outcome = await requestAdminBookings(statusFilter, roomFilter);
      if (requestId !== requestSeqRef.current) {
        return;
      }

      if (!outcome.ok) {
        if (outcome.kind === "unauthorized") {
          redirectToAdminPage("/admin/login");
          return;
        }
        setLoadError({ key, message: outcome.message });
        return;
      }

      setLoaded({ key, bookings: outcome.bookings });
    }

    void load();

    return () => {
      requestSeqRef.current += 1;
    };
  }, [statusFilter, roomFilter]);

  useEffect(() => {
    if (!cancelTarget) {
      return;
    }
    const input = document.getElementById(`cancel-note-${cancelTarget.bookingId}`);
    input?.focus();
  }, [cancelTarget]);

  function clearTransientState() {
    setActionMessage(null);
    setCancelTarget(null);
    setCancelNote("");
    setCancelError(null);
    setCancelFieldErrors({});
    setLoadError(null);
    setRefreshing(false);
  }

  function handleStatusFilterChange(value: string) {
    clearTransientState();
    setStatusFilter(value === "confirmed" || value === "cancelled" ? value : "");
  }

  function handleRoomFilterChange(value: string) {
    clearTransientState();
    setRoomFilter(value);
  }

  function resetFilters() {
    clearTransientState();
    setStatusFilter("");
    setRoomFilter("");
  }

  async function handleRefresh() {
    if (loading || refreshing) {
      return;
    }

    const key = makeFilterKey(statusFilter, roomFilter);
    const requestId = ++requestSeqRef.current;
    setRefreshing(true);
    setLoadError(null);

    const outcome = await requestAdminBookings(statusFilter, roomFilter);
    if (requestId !== requestSeqRef.current) {
      return;
    }

    setRefreshing(false);
    if (!outcome.ok) {
      if (outcome.kind === "unauthorized") {
        redirectToAdminPage("/admin/login");
        return;
      }
      setLoadError({ key, message: outcome.message });
      return;
    }

    setLoaded({ key, bookings: outcome.bookings });
  }

  function openCancel(booking: AdminBooking) {
    setActionMessage(null);
    setCancelTarget(booking);
    setCancelNote("");
    setCancelError(null);
    setCancelFieldErrors({});
  }

  function closeCancel() {
    if (cancelling) {
      return;
    }
    setCancelTarget(null);
    setCancelNote("");
    setCancelError(null);
    setCancelFieldErrors({});
  }

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);
    setLogoutError(null);
    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });

      if (response.status === 401) {
        redirectToAdminPage("/admin/login");
        return;
      }

      const result = await readAdminApiResponse<AdminLogoutData>(response);
      if (!result.ok) {
        setLogoutError(result.message);
        return;
      }

      redirectToAdminPage("/admin/login");
    } catch {
      setLogoutError("Не удалось связаться с сервером. Попробуйте выйти ещё раз.");
    } finally {
      setLoggingOut(false);
    }
  }

  async function handleConfirmCancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cancelTarget || cancelling) {
      return;
    }

    const normalizedNote = cancelNote.replace(/\r\n?/g, "\n").trim();
    setCancelFieldErrors({});
    setCancelError(null);

    if (normalizedNote.length > 1000) {
      setCancelFieldErrors({ adminNote: "Заметка не должна превышать 1000 символов." });
      return;
    }

    const cancelKey = filterKey;
    const cancelStatusFilter = statusFilter;
    setCancelling(true);
    try {
      const response = await fetch("/api/admin/bookings/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          bookingId: cancelTarget.bookingId,
          ...(normalizedNote !== "" ? { adminNote: normalizedNote } : {}),
        }),
      });

      if (response.status === 401) {
        redirectToAdminPage("/admin/login");
        return;
      }

      const result = await readAdminApiResponse<AdminCancelBookingData>(response);
      if (!result.ok) {
        if (result.fields) {
          setCancelFieldErrors(result.fields);
        }
        setCancelError(result.message);
        return;
      }

      if (!isAdminCancelBookingData(result.data) || result.data.booking.status !== "cancelled") {
        setCancelError(
          "Сервер вернул неожиданный ответ. Обновите список и проверьте статус брони.",
        );
        return;
      }

      const updatedBooking = result.data.booking;
      setLoaded((previous) => {
        if (!previous || previous.key !== cancelKey) {
          return previous;
        }
        const mapped = previous.bookings.map((item) =>
          item.bookingId === updatedBooking.bookingId ? updatedBooking : item,
        );
        return {
          key: previous.key,
          bookings:
            cancelStatusFilter === "confirmed"
              ? mapped.filter((item) => item.status === "confirmed")
              : mapped,
        };
      });
      setCancelTarget(null);
      setCancelNote("");
      setCancelError(null);
      setCancelFieldErrors({});
      setActionMessage(`Бронь ${updatedBooking.bookingId} отменена. Даты проживания освобождены.`);
    } catch {
      setCancelError("Не удалось связаться с сервером. Бронь не отменена — попробуйте ещё раз.");
    } finally {
      setCancelling(false);
    }
  }

  function renderBookingCard(booking: AdminBooking) {
    const isCancelOpen = cancelTarget?.bookingId === booking.bookingId;
    const roomName = roomNameById.get(booking.roomId) ?? booking.roomId;
    const checkIn = parseDateOnly(booking.checkIn);
    const checkOut = parseDateOnly(booking.checkOut);
    const nights =
      checkIn && checkOut && checkOut.epochDay > checkIn.epochDay
        ? countNights(checkIn, checkOut)
        : null;
    const titleId = `booking-title-${booking.bookingId}`;
    const cancelPanelId = `cancel-panel-${booking.bookingId}`;
    const noteId = `cancel-note-${booking.bookingId}`;
    const phoneDigits = booking.guestPhone.replace(/[^+\d]/g, "");

    return (
      <article
        key={booking.bookingId}
        aria-labelledby={titleId}
        className="theme-card rounded-card border border-line/80 bg-surface p-5 shadow-soft sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h3
              id={titleId}
              className="break-all font-mono text-sm font-semibold tracking-tight text-ink sm:text-base"
            >
              {booking.bookingId}
            </h3>
            <p className="text-xs text-ink-faint">
              Создана: {formatDateTime(booking.createdAt, hotelTimeZone)}
            </p>
          </div>
          <Badge variant={booking.status === "confirmed" ? "pine" : "clay"}>
            {STATUS_LABELS[booking.status]}
          </Badge>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">Домик</dt>
            <dd className="mt-1 font-medium text-ink">{roomName}</dd>
            <dd className="mt-0.5 break-all text-xs text-ink-faint">{booking.roomId}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">
              Даты проживания
            </dt>
            <dd className="mt-1 font-medium text-ink">
              {formatDateOnly(booking.checkIn)} — {formatDateOnly(booking.checkOut)}
            </dd>
            {nights !== null ? (
              <dd className="mt-0.5 text-xs text-ink-faint">{formatNights(nights)}</dd>
            ) : null}
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">Стоимость</dt>
            <dd className="mt-1 font-display text-xl font-semibold text-pine-dark">
              {formatPrice(booking.totalPrice)}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">Гость</dt>
            <dd className="mt-1 font-medium text-ink">{booking.guestName}</dd>
            <dd className="mt-0.5 text-xs text-ink-faint">Гостей: {booking.guestCount}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">Телефон</dt>
            <dd className="mt-1">
              <a
                href={`tel:${phoneDigits}`}
                className="rounded-sm font-medium text-pine-dark underline decoration-pine/30 underline-offset-4 transition-colors hover:text-ink"
              >
                {booking.guestPhone}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.14em] text-ink-faint">Email</dt>
            <dd className="mt-1 break-all">
              <a
                href={`mailto:${booking.guestEmail}`}
                className="rounded-sm font-medium text-pine-dark underline decoration-pine/30 underline-offset-4 transition-colors hover:text-ink"
              >
                {booking.guestEmail}
              </a>
            </dd>
          </div>
        </dl>

        {booking.adminNote !== "" ? (
          <div className="mt-4 rounded-field border border-line/70 bg-surface-muted px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-clay">
              Заметка администратора
            </p>
            <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-ink-muted">
              {booking.adminNote}
            </p>
          </div>
        ) : null}

        {booking.status === "confirmed" ? (
          <div className="mt-5 border-t border-line/70 pt-4">
            <Button
              type="button"
              variant={isCancelOpen ? "secondary" : "danger"}
              size="sm"
              onClick={isCancelOpen ? closeCancel : () => openCancel(booking)}
              aria-expanded={isCancelOpen}
              aria-controls={isCancelOpen ? cancelPanelId : undefined}
              disabled={cancelling}
            >
              {isCancelOpen ? "Свернуть форму отмены" : "Отменить бронь"}
            </Button>

            {isCancelOpen ? (
              <form
                id={cancelPanelId}
                onSubmit={handleConfirmCancel}
                noValidate
                aria-label={`Подтверждение отмены брони ${booking.bookingId}`}
                className="mt-4 space-y-4 rounded-field border border-danger/25 bg-danger-soft/60 p-4"
              >
                <div className="space-y-1">
                  <p className="font-semibold text-ink">
                    Отменить бронь {booking.bookingId}?
                  </p>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    Статус в Google Sheets изменится на «Отменена», а даты перестанут
                    блокироваться для новых броней. Вернуть бронь из панели нельзя.
                  </p>
                </div>

                {cancelError ? (
                  <Alert variant="error" title="Бронь не отменена">
                    <p>{cancelError}</p>
                  </Alert>
                ) : null}

                <Field
                  id={noteId}
                  label="Комментарий к отмене"
                  optionalLabel="необязательно"
                  hint="До 1000 символов. Сохраняется в поле adminNote и виден только администратору."
                  error={cancelFieldErrors.adminNote}
                >
                  <Textarea
                    value={cancelNote}
                    onChange={(event) => setCancelNote(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    placeholder="Например: гость попросил перенести поездку"
                  />
                </Field>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button type="submit" variant="danger" disabled={cancelling}>
                    {cancelling ? (
                      <>
                        <Spinner className="size-4" label="Отмена брони" />
                        Отменяем…
                      </>
                    ) : (
                      "Подтвердить отмену"
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={closeCancel}
                    disabled={cancelling}
                  >
                    Не отменять
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}
      </article>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            Список броней
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
            Данные гостей видны только в этой защищённой панели. Отмена меняет статус в Google
            Sheets и освобождает даты для новых броней.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            {refreshing ? (
              <>
                <Spinner className="size-4" label="Обновление списка" />
                Обновляем…
              </>
            ) : (
              "Обновить"
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? (
              <>
                <Spinner className="size-4" label="Выход из панели" />
                Выходим…
              </>
            ) : (
              "Выйти"
            )}
          </Button>
        </div>
      </div>

      {logoutError ? (
        <Alert variant="error" title="Не удалось выйти">
          <p>{logoutError}</p>
        </Alert>
      ) : null}

      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <Field id="admin-filter-status" label="Статус">
            <Select
              value={statusFilter}
              onChange={(event) => handleStatusFilterChange(event.target.value)}
              disabled={cancelling}
            >
              <option value="">Все статусы</option>
              <option value="confirmed">Подтверждённые</option>
              <option value="cancelled">Отменённые</option>
            </Select>
          </Field>

          <Field id="admin-filter-room" label="Домик">
            <Select
              value={roomFilter}
              onChange={(event) => handleRoomFilterChange(event.target.value)}
              disabled={cancelling}
            >
              <option value="">Все домики</option>
              {roomOptions.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex lg:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              disabled={!hasFilters || cancelling || loading || refreshing}
            >
              Сбросить фильтры
            </Button>
          </div>
        </div>
      </Card>

      {actionMessage ? (
        <Alert variant="success" title="Бронь отменена">
          <p>{actionMessage}</p>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="text-sm text-ink-muted">
          {loading
            ? "Загружаем бронирования…"
            : bookings
              ? `Найдено: ${bookings.length} ${pluralizeRu(bookings.length, BOOKING_FORMS)}`
              : ""}
        </p>
        {refreshing ? (
          <span className="inline-flex items-center gap-2 text-sm text-ink-muted">
            <Spinner className="size-4" label="Обновление списка" />
            Обновляем список…
          </span>
        ) : null}
      </div>

      {currentLoadError ? (
        <div className="space-y-3">
          <Alert variant="error" title="Не удалось загрузить бронирования">
            <p>{currentLoadError}</p>
          </Alert>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            Повторить
          </Button>
        </div>
      ) : null}

      {loading ? <AdminBookingListSkeleton /> : null}

      {!loading && bookings && bookings.length === 0 && !currentLoadError ? (
        <Card tone="muted">
          <div className="space-y-2 py-2 text-center">
            <p className="font-display text-2xl font-semibold text-ink">Броней не найдено</p>
            <p className="text-sm leading-relaxed text-ink-muted">
              {hasFilters
                ? "По выбранным фильтрам записей нет. Попробуйте изменить условия или сбросить фильтры."
                : "В таблице Bookings пока нет записей."}
            </p>
            {hasFilters ? (
              <div className="pt-2">
                <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                  Сбросить фильтры
                </Button>
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      {!loading && bookings && bookings.length > 0 ? (
        <div
          aria-busy={refreshing}
          className={cn("space-y-4 transition-opacity", refreshing && "opacity-70")}
        >
          {bookings.map((booking) => renderBookingCard(booking))}
        </div>
      ) : null}
    </div>
  );
}
