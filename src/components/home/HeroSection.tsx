import Image from "next/image";
import type { CSSProperties } from "react";

import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { ArrowRightIcon, CalendarIcon } from "@/components/ui/icons";
import { landingContent } from "@/data/landing";
import { rooms, roomTypes } from "@/data/rooms";
import { formatPrice } from "@/lib/format";

const riseDelay = (delay: number) =>
  ({ "--rise-delay": `${delay}ms` }) as CSSProperties;

export function HeroSection() {
  const { hero } = landingContent;
  const minPrice = Math.min(...rooms.map((room) => room.pricePerNight));
  const typeNames = roomTypes.map((type) => type.name.toLowerCase()).join(" и ");

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden bg-pine-dark text-canvas"
    >
      <ParallaxLayer className="absolute inset-0">
        <Image
          src={hero.image.src}
          alt={hero.image.alt}
          fill
          preload
          sizes="100vw"
          className="object-cover object-center"
        />
      </ParallaxLayer>
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(23,49,38,0.88) 0%, rgba(23,49,38,0.58) 36%, rgba(23,49,38,0.92) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden sm:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(23,49,38,0.95) 0%, rgba(23,49,38,0.78) 42%, rgba(23,49,38,0.24) 100%)",
        }}
      />

      <Container className="relative flex min-h-[41rem] flex-col justify-end py-14 sm:min-h-[45rem] sm:py-20 lg:min-h-[48rem] lg:py-24">
        <div className="max-w-3xl space-y-7">
          <p
            className="hero-rise flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-sand"
            style={riseDelay(0)}
          >
            <span aria-hidden="true" className="h-px w-8 bg-sand/70" />
            {hero.eyebrow}
          </p>

          <h1
            id="hero-heading"
            className="hero-rise text-balance font-display text-display font-semibold text-canvas"
            style={riseDelay(70)}
          >
            {hero.titleLead} <span className="text-sand">{hero.titleAccent}</span>
          </h1>

          <p
            className="hero-rise max-w-2xl text-pretty text-base leading-relaxed text-canvas/85 sm:text-lg"
            style={riseDelay(140)}
          >
            {hero.subtitle}
          </p>

          <div
            className="hero-rise flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            style={riseDelay(200)}
          >
            <ButtonLink href={hero.primaryCta.href} size="lg" variant="inverse">
              {hero.primaryCta.label}
              <ArrowRightIcon className="size-4" />
            </ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} size="lg" variant="outlineLight">
              {hero.secondaryCta.label}
            </ButtonLink>
          </div>

          <p
            className="hero-rise flex items-start gap-2 text-sm leading-relaxed text-canvas/75 sm:items-center"
            style={riseDelay(250)}
          >
            <CalendarIcon className="mt-0.5 size-4 shrink-0 text-sand sm:mt-0" />
            {hero.note}
          </p>
        </div>

        <div
          className="hero-rise mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-canvas/20 pt-6 text-sm text-canvas/80 sm:mt-12"
          style={riseDelay(300)}
        >
          <span>
            <strong className="font-semibold text-canvas">{rooms.length} домиков</strong> в каталоге
          </span>
          <span aria-hidden="true" className="size-1 rounded-full bg-canvas/40" />
          <span>два типа: {typeNames}</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-canvas/40" />
          <span>от {formatPrice(minPrice)} за сутки</span>
          <DemoBadge label="Демонстрационные данные" className="ml-auto hidden xl:inline-flex" />
        </div>
      </Container>
    </section>
  );
}
