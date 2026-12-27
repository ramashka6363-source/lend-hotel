import type { Metadata } from "next";

import { Reveal } from "@/components/motion/Reveal";
import { Alert } from "@/components/ui/Alert";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Политика конфиденциальности",
  description:
    "Демонстрационная политика конфиденциальности сайта лесного отеля: какие данные обрабатываются при бронировании и как используется Google Sheets.",
};

const sections = [
  {
    id: "general",
    title: "1. Общие положения",
    paragraphs: [
      "Настоящая политика описывает, как учебный демонстрационный сайт «Лесной отель» обращается с данными посетителей. Сайт создан как учебный проект, а не как действующий сервис бронирования.",
      "Данные оператора, реквизиты и окончательная редакция политики будут добавлены до production-запуска, когда появятся реальные сведения об отеле.",
    ],
  },
  {
    id: "current-data",
    title: "2. Какие данные обрабатываются",
    paragraphs: [
      "При оформлении брони через форму на странице «Бронирование» сайт запрашивает имя гостя, телефон, email, выбранный домик, даты заезда и выезда, количество гостей и подтверждение согласия на обработку данных. Стоимость рассчитывается на сервере по ценам каталога и сохраняется вместе с бронью.",
      "Эти данные передаются из серверного кода Next.js в Google Apps Script и записываются в Google Sheets (лист Bookings). Они используются для обработки и учёта выбранной брони; публичные ответы API не возвращают имя, телефон и email гостя.",
      "При обращении к сайту сервер может автоматически обрабатывать технические данные: IP-адрес, сведения о браузере и устройстве, дату и время запроса. Для ограничения частоты запросов IP-адрес кратковременно обрабатывается в памяти сервера в виде хеша со случайной солью и не записывается в базу данных. Технические данные нужны для работы, диагностики и защиты сайта.",
    ],
  },
  {
    id: "cookies",
    title: "3. Cookies и локальное хранилище",
    paragraphs: [
      "Обычные посетители сайта cookie не получают. Служебная cookie lend_hotel_admin_session устанавливается только после успешного входа администратора в защищённую панель /admin. Она содержит подписанный токен сессии (без пароля и персональных данных гостей), имеет флаги HttpOnly и SameSite=Lax, передаётся только по HTTPS в production и действует 8 часов. После выхода или истечения срока действия cookie очищается.",
      "В режиме AUTO сайт сохраняет в localStorage выбранную посетителем тему оформления (ключ forest-hotel-theme), чтобы она не сбрасывалась при следующем визите. Это техническая настройка интерфейса, не связанная с личными данными. В принудительных режимах NORMAL и NEW_YEAR выбор темы скрыт и localStorage не используется.",
    ],
  },
  {
    id: "booking",
    title: "4. Бронирование и Google Sheets",
    paragraphs: [
      "После отправки формы сервер проверяет поля, даты, вместимость выбранного домика и пересечения с подтверждёнными бронями, затем рассчитывает стоимость и отправляет подписанный запрос в Google Apps Script.",
      "Записи бронирований хранятся в Google Sheets (лист Bookings) через Google Apps Script. Доступ к таблице не является публичным; URL Apps Script и секрет подписи хранятся только в серверных переменных окружения. Если даты заняты или запись не удалась, бронь не подтверждается.",
      "Данные брони (включая имя, телефон, email и заметку администратора) доступны только администратору через защищённую панель /admin после серверной проверки сессии. Публичные страницы и ответы API персональные данные гостей не раскрывают. Администратор может отменить бронь, после чего её статус в Google Sheets меняется на «отменена» и даты освобождаются.",
    ],
  },
  {
    id: "security",
    title: "5. Безопасность",
    paragraphs: [
      "Секреты, включая URL Apps Script, ключ подписи запросов, хеш пароля администратора и секрет сессионной cookie, хранятся только в серверных переменных окружения и не попадают в клиентский код. Пароль администратора хранится только в виде scrypt-хеша. Форма отправляет данные только на серверные Route Handlers Next.js, а браузер не обращается к Apps Script напрямую.",
      "Административные запросы дополнительно защищены проверкой источника, ограничением частоты запросов и проверкой сессии на сервере при каждом обращении. Несмотря на принимаемые меры, ни один способ передачи данных через интернет не гарантирует абсолютную защиту. Перед production-запуском политика и меры безопасности будут проверены отдельно.",
    ],
  },
  {
    id: "rights",
    title: "6. Права посетителей и обратная связь",
    paragraphs: [
      "Запросы на доступ, исправление или удаление данных брони можно будет направить по контактам оператора. Сейчас реальные контакты отеля ещё не предоставлены, поэтому адрес для обращений на сайте не опубликован.",
      "После добавления реальных контактов отеля здесь появится адрес для обращений по вопросам персональных данных и отзыва согласия.",
    ],
  },
  {
    id: "changes",
    title: "7. Изменения политики",
    paragraphs: [
      "Политика обновляется по мере развития сайта: при подключении бронирования, добавлении административной панели и реальных данных отеля. Актуальная версия всегда опубликована на этой странице.",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <>
      <section
        aria-labelledby="privacy-heading"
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

        <Container size="narrow" className="py-14 sm:py-18 lg:py-20">
          <div className="space-y-5">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-clay">
              <span aria-hidden="true" className="h-px w-8 bg-clay/50" />
              Документы · демонстрационная версия
            </p>
            <h1
              id="privacy-heading"
              className="text-balance font-display text-title font-semibold text-ink"
            >
              Политика конфиденциальности
            </h1>
            <p className="text-pretty text-base leading-relaxed text-ink-muted sm:text-lg">
              Документ описывает текущее состояние демонстрационного сайта, включая обработку
              данных в форме бронирования.
            </p>
          </div>
        </Container>
      </section>

      <Section>
        <Container size="narrow" className="space-y-8">
          <Alert variant="info" title="Демонстрационная редакция">
            Это учебный проект. Политика не является юридическим документом действующего отеля и
            будет обновлена перед production-запуском вместе с добавлением реальных реквизитов.
          </Alert>

          <div className="space-y-8">
            {sections.map((section, index) => (
              <Reveal
                key={section.id}
                as="section"
                delay={(index % 3) * 40}
                className="space-y-3"
              >
                <h2 className="font-display text-2xl font-semibold leading-snug text-ink sm:text-3xl">
                  {section.title}
                </h2>
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-pretty text-sm leading-relaxed text-ink-muted sm:text-base"
                  >
                    {paragraph}
                  </p>
                ))}
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
