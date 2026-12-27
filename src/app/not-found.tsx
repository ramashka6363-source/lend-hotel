import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col justify-center py-16 sm:py-24">
      <div className="max-w-2xl space-y-6">
        <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-clay">
          <span aria-hidden="true" className="h-px w-8 bg-clay/50" />
          Ошибка 404
        </p>
        <h1 className="text-balance font-display text-title font-semibold text-ink">
          Страница не найдена
        </h1>
        <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
          Возможно, ссылка устарела или такого домика нет в каталоге. Вернитесь на главную или
          посмотрите доступные демонстрационные домики.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <ButtonLink href="/rooms" size="lg">
            Смотреть домики
          </ButtonLink>
          <ButtonLink href="/" variant="secondary" size="lg">
            На главную
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
