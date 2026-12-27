import { Reveal } from "@/components/motion/Reveal";
import { RoomCard } from "@/components/rooms/RoomCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { landingContent } from "@/data/landing";
import { rooms, roomTypes } from "@/data/rooms";
import { formatRoomCount } from "@/lib/format";

export function RoomsShowcaseSection() {
  const { rooms: roomsContent } = landingContent;
  const featuredRooms = roomTypes.map((type) => type.units[0]);
  const typeSummary = roomTypes
    .map((type) => `${type.name.toLowerCase()} — ${formatRoomCount(type.unitCount)}`)
    .join(", ");

  return (
    <Section tone="surface" aria-labelledby="rooms-heading">
      <Container className="space-y-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <Reveal className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              {roomsContent.eyebrow}
            </p>
            <h2
              id="rooms-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              {roomsContent.heading}
            </h2>
            <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              {roomsContent.subtitle}
            </p>
          </Reveal>
          <p className="max-w-md text-pretty text-sm leading-relaxed text-ink-muted lg:pb-1 lg:text-right">
            {roomsContent.text}
          </p>
        </div>

        <div className="rounded-card border border-line/80 bg-canvas px-5 py-4 text-sm leading-relaxed text-ink-muted sm:px-6">
          В каталоге <strong className="font-semibold text-ink">{rooms.length} домиков</strong>:{" "}
          {typeSummary}. У каждого домика свой номер и отдельная страница.
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {featuredRooms.map((room, index) => (
            <RoomCard key={room.id} room={room} revealDelay={index * 90} />
          ))}
        </div>

        <Reveal className="flex flex-col items-center gap-3 text-center">
          <ButtonLink href={roomsContent.cta.href} variant="secondary" size="lg">
            Открыть каталог — все {rooms.length} домиков
            <ArrowRightIcon className="size-4" />
          </ButtonLink>
          <p className="text-xs leading-relaxed text-ink-muted">
            На главной показаны два типа домиков. Фото, описания и характеристики — демонстрационные.
          </p>
        </Reveal>
      </Container>
    </Section>
  );
}
