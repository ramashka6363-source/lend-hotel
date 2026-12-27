import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function PagePlaceholder({ eyebrow, title, description }: PagePlaceholderProps) {
  return (
    <Container className="py-16 sm:py-24">
      <div className="max-w-2xl space-y-6">
        <Badge variant="clay">Раздел в разработке</Badge>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">{eyebrow}</p>
          <h1 className="text-balance font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-5xl">
            {title}
          </h1>
          <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
            {description}
          </p>
        </div>
        <div className="pt-2">
          <ButtonLink href="/" variant="secondary">
            На главную
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
