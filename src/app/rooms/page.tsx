import type { Metadata } from "next";

import { Reveal } from "@/components/motion/Reveal";
import { RoomCard } from "@/components/rooms/RoomCard";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { landingContent } from "@/data/landing";
import { rooms, roomTypes } from "@/data/rooms";
import { formatPrice, formatRoomCount } from "@/lib/format";

export const metadata: Metadata = {
  title: "Домики",
  description:
    "Каталог домиков лесного отеля: 4 дома у озера и 4 дома на опушке, каждый под своим номером.",
};

export default function RoomsPage() {
  const minPrice = Math.min(...rooms.map((room) => room.pricePerNight));
  const typeSummary = roomTypes
    .map(
      (type) =>
        `«${type.name}» — ${formatRoomCount(type.unitCount)} по ${formatPrice(type.pricePerNight)} за сутки`,
    )
    .join("; ");

  return (
    <>
      <section
        aria-labelledby="rooms-page-heading"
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
              Каталог домиков
            </p>
            <h1
              id="rooms-page-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              Домики среди леса
            </h1>
            <p className="text-pretty font-display text-2xl font-medium leading-snug text-pine-dark sm:text-3xl">
              {landingContent.quotes.weekend}
            </p>
            <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              В каталоге {rooms.length} домиков: {typeSummary}. У каждого домика свой номер и
              отдельная страница с описанием.
            </p>

            <ul className="flex flex-wrap gap-2.5 pt-2 text-sm text-ink-muted">
              <li className="rounded-full border border-line-strong bg-surface/80 px-4 py-2">
                <strong className="font-semibold text-ink">{rooms.length} домиков</strong> в
                каталоге
              </li>
              <li className="rounded-full border border-line-strong bg-surface/80 px-4 py-2">
                {roomTypes.length} типа домиков
              </li>
              <li className="rounded-full border border-line-strong bg-surface/80 px-4 py-2">
                от {formatPrice(minPrice)} за сутки
              </li>
            </ul>
          </div>
        </Container>
      </section>

      <Section aria-label="Список домиков">
        <Container className="space-y-12">
          <Alert variant="info" title="Демонстрационные материалы" className="max-w-3xl">
            Фотографии, описания, планировки и удобства домиков — демонстрационные. Названия,
            количество домиков и цены предоставлены для сайта; у каждого домика свой номер.
          </Alert>

          {roomTypes.map((type) => (
            <section
              key={type.id}
              id={`type-${type.id}`}
              aria-labelledby={`type-${type.id}-heading`}
              className="scroll-mt-24 space-y-6"
            >
              <Reveal className="flex flex-col gap-4 border-t border-line/70 pt-8 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
                    {formatRoomCount(type.unitCount)} под разными номерами
                  </p>
                  <h2
                    id={`type-${type.id}-heading`}
                    className="text-balance font-display text-3xl font-semibold text-ink sm:text-4xl"
                  >
                    {type.name}
                  </h2>
                  <p className="text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
                    {type.shortDescription}
                  </p>
                </div>
                <div className="shrink-0 sm:text-right">
                  <p className="font-display text-3xl font-semibold leading-none text-pine-dark sm:text-4xl">
                    {formatPrice(type.pricePerNight)}
                  </p>
                  <p className="mt-2 text-sm text-ink-muted">за сутки</p>
                </div>
              </Reveal>

              <div className="grid gap-6 md:grid-cols-2">
                {type.units.map((room, index) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    revealDelay={index * 70}
                  />
                ))}
              </div>
            </section>
          ))}
        </Container>
      </Section>

      <Section tone="pine" aria-labelledby="rooms-cta-heading" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at top right, rgba(215,184,139,0.16), transparent 55%)",
          }}
        />
        <Container className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sand">
              Следующий шаг
            </p>
            <h2
              id="rooms-cta-heading"
              className="text-balance font-display text-3xl font-semibold text-canvas sm:text-4xl"
            >
              Понравился домик? Забронируйте его после выбора дат.
            </h2>
            <p className="text-pretty text-sm leading-relaxed text-canvas/75 sm:text-base">
              Онлайн-бронирование подключено к Google Sheets: выберите домик, проверьте свободные
              даты и оставьте контакты. Стоимость рассчитывает сервер, онлайн-оплаты нет.
            </p>
          </Reveal>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <ButtonLink href="/booking" variant="inverse" size="lg">
              Перейти к бронированию
            </ButtonLink>
            <ButtonLink href="/contacts" variant="outlineLight" size="lg">
              Контакты
            </ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
