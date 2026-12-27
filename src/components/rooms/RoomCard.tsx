import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { AreaIcon, UsersIcon } from "@/components/ui/icons";
import { formatBedrooms, formatPrice } from "@/lib/format";
import type { Room } from "@/data/rooms";

type RoomCardProps = {
  room: Room;
  headingLevel?: "h2" | "h3";
  imageSizes?: string;
  className?: string;
  revealDelay?: number;
};

export function RoomCard({
  room,
  headingLevel = "h3",
  imageSizes = "(min-width: 768px) 50vw, 100vw",
  className,
  revealDelay = 0,
}: RoomCardProps) {
  const Heading = headingLevel;
  const cover = room.images[0];

  return (
    <Reveal
      as="article"
      delay={revealDelay}
      className={`card-lift theme-card group flex h-full flex-col overflow-hidden rounded-card border border-line/80 bg-surface shadow-soft ${className ?? ""}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
        <Image
          src={cover.src}
          alt={cover.alt}
          fill
          sizes={imageSizes}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-pine-dark/45 via-transparent to-transparent"
        />
        <DemoBadge className="absolute left-4 top-4" />
        <Badge variant="clay" className="absolute bottom-4 left-4">
          №{room.unitNumber}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="space-y-2">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-clay">
            {room.tagline}
          </p>
          <Heading className="font-display text-[1.75rem] font-semibold leading-tight text-ink">
            {room.name}
          </Heading>
        </div>

        <p className="text-sm leading-relaxed text-ink-muted">{room.shortDescription}</p>

        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink-muted">
          <li className="inline-flex items-center gap-1.5">
            <UsersIcon className="size-4 shrink-0 text-pine" />
            до {room.capacity} гостей
          </li>
          <li className="inline-flex items-center gap-1.5">
            <AreaIcon className="size-4 shrink-0 text-pine" />
            {room.areaSqm} м²
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-clay" />
            {formatBedrooms(room.bedrooms)}
          </li>
        </ul>

        <div className="mt-auto space-y-4 border-t border-line/70 pt-5">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <p className="font-display text-3xl font-semibold leading-none text-pine-dark">
              {formatPrice(room.pricePerNight)}
            </p>
            <p className="text-xs leading-snug text-ink-muted">за сутки</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <ButtonLink
              href={`/rooms/${room.slug}`}
              fullWidth
              aria-label={`Подробнее о домике «${room.name}»`}
            >
              Подробнее о домике
            </ButtonLink>
            <ButtonLink
              href={`/booking?room=${room.slug}`}
              variant="secondary"
              fullWidth
              aria-label={`Выбрать даты для домика «${room.name}»`}
            >
              Выбрать даты
            </ButtonLink>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
