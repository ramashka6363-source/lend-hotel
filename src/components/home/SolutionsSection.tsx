import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { Section } from "@/components/ui/Section";
import { landingContent } from "@/data/landing";

export function SolutionsSection() {
  const { solutions } = landingContent;

  return (
    <Section
      tone="pine"
      aria-labelledby="solutions-heading"
      className="relative isolate overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at top right, rgba(215,184,139,0.18), transparent 52%), radial-gradient(ellipse at bottom left, rgba(42,87,68,0.55), transparent 58%)",
        }}
      />

      <Container className="space-y-12">
        <Reveal className="max-w-2xl space-y-4">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-sand">
            <span aria-hidden="true" className="h-px w-8 bg-sand/60" />
            {solutions.eyebrow}
          </p>
          <h2
            id="solutions-heading"
            className="text-balance font-display text-title font-semibold text-canvas"
          >
            {solutions.heading}
          </h2>
          <p className="text-pretty text-base leading-relaxed text-canvas/75 sm:text-lg">
            {solutions.subtitle}
          </p>
        </Reveal>

        <ol className="grid gap-6 md:grid-cols-3">
          {solutions.items.map((item, index) => (
            <Reveal
              as="li"
              key={item.id}
              delay={index * 90}
              className="card-lift theme-card theme-card-dark group flex h-full flex-col overflow-hidden rounded-card border border-canvas/15 bg-canvas/[0.06]"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-pine-dark">
                <Image
                  src={item.image.src}
                  alt={item.image.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-pine-dark/70 via-transparent to-pine-dark/15"
                />
                <span className="absolute left-4 top-4 inline-flex size-11 items-center justify-center rounded-full bg-canvas font-display text-lg font-semibold leading-none text-pine-dark shadow-lift sm:left-5 sm:top-5">
                  {item.number}
                </span>
                <DemoBadge className="absolute bottom-4 right-4" />
              </div>

              <div className="flex flex-1 flex-col gap-3 p-6 sm:p-7">
                <h3 className="text-balance font-display text-2xl font-semibold leading-tight text-canvas">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-canvas/75">{item.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
