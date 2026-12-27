import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { Section } from "@/components/ui/Section";
import { landingContent } from "@/data/landing";

export function PainsSection() {
  const { pains } = landingContent;

  return (
    <Section tone="surface" aria-labelledby="pains-heading">
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:items-center lg:gap-16 xl:gap-20">
        <div className="space-y-8">
          <Reveal className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              {pains.eyebrow}
            </p>
            <h2
              id="pains-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              {pains.heading}
            </h2>
          </Reveal>

          <Reveal
            as="figure"
            className="relative overflow-hidden rounded-card border border-line/80 bg-surface-muted"
          >
            <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[4/5]">
              <Image
                src={pains.image.src}
                alt={pains.image.alt}
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-pine-dark/80 via-pine-dark/10 to-transparent"
              />
              <figcaption className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 p-5 text-sm font-medium text-canvas/90">
                {pains.imageCaption}
                <DemoBadge />
              </figcaption>
            </div>
          </Reveal>
        </div>

        <ol className="flex flex-col gap-4 sm:gap-5">
          {pains.items.map((item, index) => (
            <Reveal
              as="li"
              key={item.id}
              delay={index * 70}
              className="card-lift theme-card rounded-card border border-line/80 bg-canvas p-6 transition-colors duration-200 hover:border-line-strong sm:p-7"
            >
              <div className="flex gap-4 sm:gap-6">
                <span
                  aria-hidden="true"
                  className="shrink-0 font-display text-3xl font-semibold leading-none text-clay/70 sm:text-4xl"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 space-y-3">
                  <h3 className="text-balance font-display text-2xl font-semibold leading-tight text-ink sm:text-[1.75rem]">
                    {item.title}
                  </h3>
                  <blockquote className="border-l-2 border-clay/40 pl-4 text-sm leading-relaxed text-ink-muted sm:text-base">
                    «{item.quote}»
                  </blockquote>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
