import type { Metadata } from "next";

import { Reveal } from "@/components/motion/Reveal";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Контакты",
  description:
    "Контакты лесного отеля появятся после предоставления реальных данных. Сейчас сайт работает в демонстрационном режиме.",
};

const contactPlaceholders = [
  {
    id: "phone",
    label: "Телефон",
    value: "Будет добавлен",
    note: "Здесь появится номер для связи с отелем и бронирования.",
  },
  {
    id: "email",
    label: "Email",
    value: "Будет добавлен",
    note: "Здесь появится адрес для вопросов о проживании и бронировании.",
  },
  {
    id: "address",
    label: "Адрес",
    value: "Будет добавлен",
    note: "Здесь появятся адрес отеля и понятное описание, как добраться.",
  },
] as const;

export default function ContactsPage() {
  return (
    <>
      <section
        aria-labelledby="contacts-heading"
        className="relative isolate overflow-hidden border-b border-line/70 bg-surface"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(ellipse at top right, var(--app-pine-soft), transparent 55%), radial-gradient(ellipse at bottom left, var(--app-clay-soft), transparent 52%)",
          }}
        />

        <Container className="py-14 sm:py-18 lg:py-24">
          <div className="max-w-3xl space-y-6">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              <span aria-hidden="true" className="h-px w-8 bg-clay/50" />
              Контакты
            </p>
            <h1
              id="contacts-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              Связаться с отелем
            </h1>
            <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              Мы не показываем вымышленные телефон, email или адрес. Реальные контактные данные
              появятся здесь после того, как их предоставит отель.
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
      </section>

      <Section aria-labelledby="contacts-details-heading">
        <Container className="space-y-10">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              Контактные данные
            </p>
            <h2
              id="contacts-details-heading"
              className="text-balance font-display text-3xl font-semibold text-ink sm:text-4xl"
            >
              Что появится на этой странице
            </h2>
          </Reveal>

          <div className="grid gap-5 md:grid-cols-3">
            {contactPlaceholders.map((item, index) => (
              <Reveal key={item.id} delay={index * 80} className="h-full">
                <Card className="flex h-full flex-col gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
                    {item.label}
                  </p>
                  <p className="font-display text-2xl font-semibold text-ink">{item.value}</p>
                  <p className="text-sm leading-relaxed text-ink-muted">{item.note}</p>
                </Card>
              </Reveal>
            ))}
          </div>

          <Alert variant="info" title="Демонстрационная версия" className="max-w-3xl">
            Сейчас сайт не принимает обращения через форму и не публикует контакты. Бронирование
            уже работает на отдельной странице, но реальные контакты отеля пока не предоставлены —
            после их добавления здесь появятся актуальные способы связи.
          </Alert>
        </Container>
      </Section>
    </>
  );
}
