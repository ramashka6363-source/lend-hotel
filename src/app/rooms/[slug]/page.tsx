import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion/Reveal";
import { RoomCard } from "@/components/rooms/RoomCard";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import {
  AreaIcon,
  BedIcon,
  CheckIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { getRoomBySlug, rooms } from "@/data/rooms";
import { formatBedrooms, formatPrice, formatRoomCount } from "@/lib/format";

// Доступ к params в Next 16 с cacheComponents: разрешаем блокирующую отрисовку
// статически сгенерированной страницы домика без ошибки instant-navigation.
export const instant = false;

type RoomPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return rooms.map((room) => ({ slug: room.slug }));
}

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const { slug } = await params;
  const room = getRoomBySlug(slug);

  if (!room) {
    return { title: "Домик не найден" };
  }

  return {
    title: `${room.name} — демо-домик`,
    description: room.shortDescription,
  };
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { slug } = await params;
  const room = getRoomBySlug(slug);

  if (!room) {
    notFound();
  }

  const cover = room.images[0];
  const thumbnails = room.images.slice(1, 4);
  const siblingCount = rooms.filter((item) => item.typeId === room.typeId).length;
  const otherRooms = rooms.filter((item) => item.typeId !== room.typeId).slice(0, 3);

  return (
    <>
      <Section spacing="compact" tone="surface" className="border-b border-line/70">
        <Container className="space-y-8">
          <nav aria-label="Хлебные крошки">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <li>
                <Link
                  href="/"
                  className="rounded-full transition-colors duration-200 hover:text-pine-dark"
                >
                  Главная
                </Link>
              </li>
              <li aria-hidden="true" className="text-ink-faint">
                /
              </li>
              <li>
                <Link
                  href="/rooms"
                  className="rounded-full transition-colors duration-200 hover:text-pine-dark"
                >
                  Домики
                </Link>
              </li>
              <li aria-hidden="true" className="text-ink-faint">
                /
              </li>
              <li aria-current="page" className="font-medium text-ink">
                {room.name}
              </li>
            </ol>
          </nav>

          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="clay">Демо-фото и характеристики</Badge>
              <Badge variant="outline">{room.tagline}</Badge>
            </div>
            <h1 className="text-balance font-display text-title font-semibold text-ink">
              {room.name}
            </h1>
            <p className="max-w-2xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              {room.shortDescription}
            </p>
            <p className="text-sm leading-relaxed text-ink-muted">
              Тип «{room.typeName}» — {formatRoomCount(siblingCount)} под разными номерами.{" "}
              <Link
                href={`/rooms#type-${room.typeId}`}
                className="font-medium text-pine underline decoration-pine/30 underline-offset-4 transition-colors duration-200 hover:text-pine-dark hover:decoration-pine"
              >
                Другие номера этого типа
              </Link>
            </p>
          </div>
        </Container>
      </Section>

      <Section aria-label="Описание домика">
        <Container className="space-y-12">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <figure className="relative aspect-[4/3] overflow-hidden rounded-card border border-line/80 bg-surface-muted shadow-soft">
              <Image
                src={cover.src}
                alt={cover.alt}
                fill
                preload
                sizes="(min-width: 1024px) 62vw, 100vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-pine-dark/35 via-transparent to-transparent"
              />
              <DemoBadge className="absolute left-4 top-4" />
              <figcaption className="sr-only">
                Демонстрационное фото домика «{room.name}»
              </figcaption>
            </figure>

            <div className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:grid-rows-3">
              {thumbnails.map((image) => (
                <figure
                  key={`${image.src}-${image.alt}`}
                  className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line/80 bg-surface-muted lg:aspect-auto lg:min-h-0"
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    sizes="(min-width: 1024px) 30vw, 33vw"
                    className="object-cover"
                  />
                  <DemoBadge className="absolute left-3 top-3 hidden sm:inline-flex" />
                </figure>
              ))}
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
            <Reveal className="space-y-10">
              <div className="space-y-4">
                <h2 className="font-display text-3xl font-semibold text-ink">О домике</h2>
                {room.description.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-pretty text-base leading-relaxed text-ink-muted"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="space-y-5">
                <h2 className="font-display text-3xl font-semibold text-ink">Что внутри</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {room.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-start gap-3 rounded-2xl border border-line/70 bg-surface px-4 py-3 text-sm leading-relaxed text-ink"
                    >
                      <CheckIcon className="mt-0.5 size-4 shrink-0 text-pine" />
                      {amenity}
                    </li>
                  ))}
                </ul>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Список удобств, планировка и фотографии приведены как демонстрационные данные.
                </p>
              </div>
            </Reveal>

            <aside aria-label="Стоимость и бронирование" className="lg:sticky lg:top-24 lg:self-start">
              <div className="theme-card space-y-6 rounded-card border border-line/80 bg-surface p-6 shadow-soft sm:p-7">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
                    Стоимость
                  </p>
                  <p className="font-display text-4xl font-semibold leading-none text-pine-dark">
                    {formatPrice(room.pricePerNight)}
                  </p>
                  <p className="text-sm text-ink-muted">за сутки</p>
                </div>

                <dl className="space-y-3 border-y border-line/70 py-5 text-sm">
                  <div className="flex items-center gap-3">
                    <UsersIcon className="size-5 shrink-0 text-pine" />
                    <dt className="text-ink-muted">Вместимость</dt>
                    <dd className="ml-auto text-right font-medium text-ink">
                      до {room.capacity} гостей
                    </dd>
                  </div>
                  <div className="flex items-center gap-3">
                    <AreaIcon className="size-5 shrink-0 text-pine" />
                    <dt className="text-ink-muted">Площадь</dt>
                    <dd className="ml-auto text-right font-medium text-ink">{room.areaSqm} м²</dd>
                  </div>
                  <div className="flex items-center gap-3">
                    <BedIcon className="size-5 shrink-0 text-pine" />
                    <dt className="text-ink-muted">Спальни</dt>
                    <dd className="ml-auto text-right font-medium text-ink">
                      {formatBedrooms(room.bedrooms)}
                    </dd>
                  </div>
                  <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" />
                    <dt className="sr-only">Кровати</dt>
                    <dd className="text-ink">{room.beds}</dd>
                  </div>
                </dl>

                <div className="space-y-2.5">
                  <ButtonLink href={`/booking?room=${room.slug}`} size="lg" fullWidth>
                    Забронировать
                  </ButtonLink>
                  <ButtonLink href="/rooms" variant="secondary" fullWidth>
                    Все домики
                  </ButtonLink>
                </div>

                <Alert variant="info">
                  На странице бронирования сервер проверит доступность дат, рассчитает стоимость и
                  сохранит бронь в Google Sheets. Онлайн-оплата не предусмотрена.
                </Alert>
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      <Section
        tone="surface"
        aria-labelledby="other-rooms-heading"
        className="border-t border-line/70"
      >
        <Container className="space-y-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <Reveal className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
                Смотрите также
              </p>
              <h2
                id="other-rooms-heading"
                className="text-balance font-display text-3xl font-semibold text-ink sm:text-4xl"
              >
                Другие домики
              </h2>
            </Reveal>
            <ButtonLink href="/rooms" variant="secondary">
              Весь каталог
            </ButtonLink>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {otherRooms.map((otherRoom, index) => (
              <RoomCard
                key={otherRoom.id}
                room={otherRoom}
                revealDelay={index * 80}
                imageSizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              />
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
