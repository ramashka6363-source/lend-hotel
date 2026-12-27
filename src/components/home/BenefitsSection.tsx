import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { InfoIcon } from "@/components/ui/icons";
import { Section } from "@/components/ui/Section";
import { landingContent } from "@/data/landing";

export function BenefitsSection() {
  const { benefits } = landingContent;

  return (
    <Section aria-labelledby="benefits-heading">
      <Container className="space-y-12">
        <Reveal className="max-w-3xl space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
            {benefits.eyebrow}
          </p>
          <h2
            id="benefits-heading"
            className="text-balance font-display text-title font-semibold text-ink"
          >
            {benefits.heading}
          </h2>
          <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
            {benefits.subtitle}
          </p>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {benefits.items.map((item, index) => (
            <Reveal
              as="article"
              key={item.id}
              delay={index * 80}
              className="card-lift theme-card group flex h-full flex-col overflow-hidden rounded-card border border-line/80 bg-surface shadow-soft"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-surface-muted">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  fill
                  sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <DemoBadge className="absolute left-4 top-4" />
              </div>
              <div className="flex flex-1 flex-col gap-2.5 p-6">
                <h3 className="font-display text-2xl font-semibold leading-tight text-ink">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-muted sm:items-center">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-clay sm:mt-0" />
          {benefits.note}
        </p>
      </Container>
    </Section>
  );
}
