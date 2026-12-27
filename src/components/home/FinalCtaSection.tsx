import Image from "next/image";

import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { landingContent } from "@/data/landing";

export function FinalCtaSection() {
  const { finalCta } = landingContent;

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative isolate overflow-hidden bg-pine-dark text-canvas"
    >
      <Image
        src={finalCta.image.src}
        alt={finalCta.image.alt}
        fill
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(23,49,38,0.9) 0%, rgba(23,49,38,0.7) 46%, rgba(23,49,38,0.92) 100%)",
        }}
      />

      <Container className="relative flex min-h-[30rem] flex-col items-center justify-center py-16 text-center sm:min-h-[34rem] sm:py-20">
        <Reveal className="max-w-2xl space-y-6">
          <h2
            id="final-cta-heading"
            className="text-balance font-display text-title font-semibold text-canvas"
          >
            {finalCta.heading}
          </h2>
          <p className="text-pretty text-base leading-relaxed text-canvas/85 sm:text-lg">
            {finalCta.text}
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row sm:flex-wrap">
            <ButtonLink href={finalCta.primaryCta.href} size="lg" variant="inverse">
              {finalCta.primaryCta.label}
              <ArrowRightIcon className="size-4" />
            </ButtonLink>
            <ButtonLink href={finalCta.secondaryCta.href} size="lg" variant="outlineLight">
              {finalCta.secondaryCta.label}
            </ButtonLink>
          </div>
          <p className="text-xs leading-relaxed text-canvas/65">
            Демонстрационный текст и изображение · фото Burst
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
