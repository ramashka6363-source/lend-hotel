import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { ArrowRightIcon } from "@/components/ui/icons";
import { landingContent } from "@/data/landing";

export function UspSection() {
  const { usp } = landingContent;

  return (
    <section
      aria-labelledby="usp-heading"
      className="relative isolate overflow-hidden bg-pine-dark text-canvas"
    >
      <Image
        src={usp.image.src}
        alt={usp.image.alt}
        fill
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 sm:hidden"
        style={{
          background:
            "linear-gradient(180deg, rgba(23,49,38,0.9) 0%, rgba(23,49,38,0.82) 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden sm:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(23,49,38,0.95) 0%, rgba(23,49,38,0.82) 46%, rgba(23,49,38,0.22) 100%)",
        }}
      />

      <Container className="relative flex min-h-[34rem] items-center py-16 sm:min-h-[36rem] sm:py-20 lg:min-h-[38rem]">
        <Reveal className="max-w-2xl space-y-6">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-sand">
            <span aria-hidden="true" className="h-px w-8 bg-sand/60" />
            {usp.eyebrow}
          </p>
          <h2
            id="usp-heading"
            className="text-balance font-display text-title font-semibold text-canvas"
          >
            {usp.heading}
          </h2>
          <p className="text-pretty text-lg font-medium leading-relaxed text-canvas sm:text-xl">
            {usp.lead}
          </p>
          <p className="max-w-xl text-pretty text-sm leading-relaxed text-canvas/80 sm:text-base">
            {usp.text}
          </p>
          <div className="pt-2">
            <ButtonLink href={usp.cta.href} size="lg" variant="inverse">
              {usp.cta.label}
              <ArrowRightIcon className="size-4" />
            </ButtonLink>
          </div>
        </Reveal>
      </Container>

      <DemoBadge className="absolute bottom-5 right-5 z-10" />
    </section>
  );
}
