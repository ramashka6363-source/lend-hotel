import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingForm, BookingFormSkeleton } from "@/components/booking/BookingForm";
import { Reveal } from "@/components/motion/Reveal";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { rooms } from "@/data/rooms";
import { getHotelTimeZone } from "@/lib/booking/time";
import type { BookingRoomOption } from "@/lib/booking/types";

export const metadata: Metadata = {
  title: "Бронирование",
  description:
    "Онлайн-бронирование домика в лесном отеле: выберите домик и даты, проверьте доступность и стоимость, оставьте контакты. Подтверждение — после записи в Google Sheets.",
};

const steps = [
  {
    number: "01",
    title: "Выбираете домик и даты",
    text: "Укажите даты заезда и выезда, количество гостей и контактные данные в форме.",
  },
  {
    number: "02",
    title: "Проверяете доступность и стоимость",
    text: "Сервер проверяет пересечения с подтверждёнными бронями в Google Sheets и рассчитывает цену по данным каталога.",
  },
  {
    number: "03",
    title: "Получаете подтверждение после записи",
    text: "Бронь создаётся только после успешной записи в лист Bookings. Если даты заняты, подтверждение не появится.",
  },
] as const;

export default function BookingPage() {
  const roomOptions: BookingRoomOption[] = rooms.map((room) => ({
    id: room.id,
    slug: room.slug,
    name: room.name,
    typeName: room.typeName,
    pricePerNight: room.pricePerNight,
    capacity: room.capacity,
  }));
  const hotelTimeZone = getHotelTimeZone();

  return (
    <>
      <section
        aria-labelledby="booking-heading"
        className="relative isolate overflow-hidden border-b border-line/70 bg-surface"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at top right, var(--app-pine-soft), transparent 55%), radial-gradient(ellipse at bottom left, var(--app-clay-soft), transparent 52%)",
          }}
        />

        <Container className="py-14 sm:py-18 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              <span aria-hidden="true" className="h-px w-8 bg-clay/50" />
              Бронирование · запись в Google Sheets
            </p>
            <h1
              id="booking-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              Забронировать домик
            </h1>
            <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              Выберите домик, даты и количество гостей. Сервер проверит доступность, рассчитает
              стоимость по ценам каталога и сохранит бронь только после успешной записи. Онлайн-оплаты
              на сайте нет.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href="#booking-form" size="lg">
                Перейти к форме
              </ButtonLink>
              <ButtonLink href="/rooms" variant="secondary" size="lg">
                Смотреть домики
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>

      <Section id="booking-form" aria-label="Форма бронирования" className="scroll-mt-20">
        <Container className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)] lg:items-start">
          <div className="min-w-0">
            <Suspense fallback={<BookingFormSkeleton />}>
              <BookingForm roomOptions={roomOptions} hotelTimeZone={hotelTimeZone} />
            </Suspense>
          </div>

          <aside aria-label="Как проходит бронирование" className="min-w-0">
            <Reveal className="space-y-6 lg:sticky lg:top-24">
              <div className="theme-card space-y-5 rounded-card border border-line/80 bg-surface p-6 shadow-soft">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
                    Порядок действий
                  </p>
                  <h2 className="font-display text-2xl font-semibold leading-tight text-ink">
                    Как проходит бронирование
                  </h2>
                </div>

                <ol className="space-y-4">
                  {steps.map((step, index) => (
                    <li
                      key={step.number}
                      className={
                        index > 0
                          ? "flex gap-4 border-t border-line/70 pt-4"
                          : "flex gap-4"
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="font-display text-2xl font-semibold leading-none text-clay/70"
                      >
                        {step.number}
                      </span>
                      <div className="space-y-1">
                        <h3 className="font-medium leading-snug text-ink">{step.title}</h3>
                        <p className="text-sm leading-relaxed text-ink-muted">{step.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <Alert variant="info" title="Без онлайн-оплаты">
                Первая версия не принимает платежи на сайте. Бронь фиксирует выбранные даты, домик,
                количество гостей и рассчитанную сервером стоимость.
              </Alert>

              <Alert variant="warning" title="Демонстрационный проект">
                Названия и цены домиков предоставлены для сайта; фотографии, описания и
                характеристики пока демонстрационные.
              </Alert>
            </Reveal>
          </aside>
        </Container>
      </Section>
    </>
  );
}
