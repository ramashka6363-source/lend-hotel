# Лесной отель — учебный сайт

Демонстрационный учебный проект сайта лесного отеля. Правила разработки, архитектура и этапы описаны в [`AGENTS.md`](./AGENTS.md).

## Текущий статус

Статус по этапам `AGENTS.md`:

- этапы 2–4 (завершены): каркас Next.js (App Router), React, TypeScript, Tailwind CSS; дизайн-токены обычной природной и новогодней тем; UI-компоненты и адаптивный layout (Header, мобильное меню, Footer); лендинг `/` (hero, боли, решения, преимущества, УТП, витрина домиков, финальный CTA и короткие цитаты-разделители); каталог `/rooms` и страницы домиков `/rooms/[slug]`; честные страницы `/contacts` и `/privacy` и страница 404;
- этап 5 (завершён и подключён): Google Apps Script Web App в [`google-apps-script/`](./google-apps-script/README.md) — лист `Bookings`, подпись запросов, `LockService`, проверка пересечений, создание/чтение/список/смена статуса брони. Живые запросы к развёрнутому Web App проверены;
- этап 6 (завершён): серверные Route Handlers `/api/availability` и `/api/bookings`, подписанный серверный клиент Apps Script, серверная валидация и расчёт стоимости по каталогу, rate limiting и honeypot, форма бронирования на `/booking` с проверкой доступности, состояниями загрузки, ошибок и подтверждением после записи в Google Sheets;
- этап 7 (завершён): защищённая авторизация администратора (scrypt-хеш пароля, HMAC-подписанная сессия в HttpOnly-cookie), ранние редиректы `src/proxy.ts` и независимая проверка сессии на страницах `/admin` и в каждом административном Route Handler; панель `/admin` со списком броней, фильтрами по статусу и домику, отменой с комментарием и выходом; скрипт `npm run admin:hash-password` для генерации хеша пароля;
- этап 8 (завершён): лёгкие анимации и parallax без сторонних библиотек — появление блоков при прокрутке (`Reveal` + `IntersectionObserver` + CSS), вход первого экрана, мягкий parallax фонового изображения hero (`requestAnimationFrame` + пассивный `scroll`), аккуратный подъём карточек при наведении; все эффекты отключаются при `prefers-reduced-motion: reduce`, формы и навигация не блокируются;
- этап 9 (завершён): автотесты бизнес-логики и безопасности на встроенном `node:test` (+ `tsx`) — строгий разбор дат и расчёт ночей, валидаторы гостей и контактов, расчёт стоимости и вместимости, парсинг запросов, подпись и разбор ответов Apps Script, scrypt-хеш и HMAC-сессия администратора, заголовки ответов, проверка источника и rate limiting; дополнительно живые HTTP-проверки публичного API и защиты `/admin`, прогон Lighthouse по всем публичным страницам (Accessibility/SEO/Best Practices — 1.0) и проверка отсутствия секретов в клиентском бандле;
- каталог состоит из 8 демонстрационных домиков: 4 «Дома у озера» (20 000 ₽ за сутки) и 4 «Дома на опушке» (16 000 ₽ за сутки), у каждого свой номер и стабильный ID;
- режимы тем `AUTO` / `NORMAL` / `NEW_YEAR`, переключатель темы в шапке и мобильном меню (только в `AUTO`), снегопад в новогодней теме с отключением при `prefers-reduced-motion`.

Фото и часть описаний/характеристик пока демонстрационные и явно помечены в интерфейсе. Названия домиков, количество и цены предоставлены для сайта. Источники и лицензии фото — в [`public/images/stock/CREDITS.md`](./public/images/stock/CREDITS.md).

Отзывы в первую версию не входят. Для реальной записи брони и работы админ-панели нужны развёрнутый Apps Script и заполненные `APPS_SCRIPT_URL`, `APPS_SCRIPT_SIGNING_SECRET`, `ADMIN_LOGIN`, `ADMIN_PASSWORD_HASH` и `SESSION_SECRET` в `.env.local`; шаги настройки Apps Script — в [`google-apps-script/README.md`](./google-apps-script/README.md), настройки входа — в разделе «Административная панель и авторизация» ниже.

## Стек

- Next.js 16.5.3 (App Router, Turbopack);
- React 19.3.1;
- TypeScript 5 (строгий режим);
- Tailwind CSS 4.3.3 (подключается через `@tailwindcss/turbopack` в `next.config.ts`);
- ESLint 10 (`eslint-config-next`);
- тесты: встроенный `node:test` и `tsx` (dev-зависимость только для запуска TypeScript из Node).

Дополнительных runtime-библиотек и баз данных не добавлялось.

## Требования

- Node.js 24 LTS или новее (локально проект проверялся на Node 26), npm 11;
- Git для версионирования.

## Запуск

```bash
npm install
npm run dev
```

Сайт откроется на [http://localhost:3000](http://localhost:3000).

Если в Windows PowerShell блокируется `npm.ps1` политикой выполнения, используйте `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

## Скрипты

| Команда | Назначение |
|---|---|
| `npm run dev` | Запуск сервера разработки |
| `npm run build` | Production-сборка |
| `npm run start` | Запуск production-сборки |
| `npm run lint` | Проверка ESLint |
| `npm run typecheck` | Проверка типов TypeScript (`tsc --noEmit`) |
| `npm run test` | Юнит-тесты бизнес-логики и безопасности (`node:test` + `tsx`) |
| `npm run test:watch` | Юнит-тесты в режиме наблюдения |
| `npm run admin:hash-password` | Генерация `ADMIN_PASSWORD_HASH` (scrypt) для нового пароля администратора |

## Переменные окружения

Скопируйте `.env.example` в `.env.local` и заполните значения. Файл `.env.local` игнорируется Git и не должен попадать в репозиторий. Секреты доступны только серверному коду — не добавляйте к ним префикс `NEXT_PUBLIC_`.

| Переменная | Назначение | Секрет |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Публичный адрес сайта | нет |
| `THEME_MODE` | Режим темы: `AUTO`, `NORMAL` или `NEW_YEAR` | нет |
| `HOTEL_TIMEZONE` | Часовой пояс отеля (IANA) | нет |
| `NEW_YEAR_STARTS_AT`, `NEW_YEAR_ENDS_AT` | Границы новогоднего периода для `AUTO` | нет |
| `APPS_SCRIPT_URL` | URL Google Apps Script Web App | да |
| `APPS_SCRIPT_SIGNING_SECRET` | Секрет подписи запросов к Apps Script | да |
| `ADMIN_LOGIN` | Логин администратора | да |
| `ADMIN_PASSWORD_HASH` | scrypt-хеш пароля администратора (`scrypt:16384:8:1:<saltHex>:<derivedKeyHex>`) | да |
| `SESSION_SECRET` | Секрет HMAC-подписи сессионной cookie (не короче 32 байт) | да |

Все перечисленные переменные используются сайтом. Значения с заглушками (`replace-with…`, `change-me…`, `your_…`, `example…`) считаются незаданными: без корректных `ADMIN_LOGIN`, `ADMIN_PASSWORD_HASH` и `SESSION_SECRET` вход администратора отвечает `503 ADMIN_AUTH_NOT_CONFIGURED`. После изменения `.env.local` перезапустите сервер разработки; для production-сборки значения читаются на этапе сборки/запуска. В `.env.example` только заглушки.

### Административная панель и авторизация

- Пароль администратора не хранится в открытом виде. Команда `npm run admin:hash-password` (или `npm.cmd run admin:hash-password` в Windows PowerShell) запрашивает пароль скрытым вводом (либо принимает его из `ADMIN_PASSWORD` или stdin), проверяет длину 12–256 символов и печатает готовую строку для `ADMIN_PASSWORD_HASH`. Формат хеша — `scrypt:N:r:p:<saltHex>:<derivedKeyHex>`, параметры `N=16384`, `r=8`, `p=1`, соль 16 байт, ключ 64 байта; разделитель `:` выбран вместо `$`, потому что загрузчик `.env` в Next.js раскрывает `$имя` как переменную окружения и искажает хеш. Сам пароль нигде не сохраняется. Проверка на сервере сравнивает хеши за постоянное время (`timingSafeEqual`).
- `SESSION_SECRET` — случайная строка не короче 32 байт (например, 48 случайных байт в base64url). Смена `SESSION_SECRET` или `ADMIN_PASSWORD_HASH` завершает все активные сессии администратора.
- После успешного входа `POST /api/admin/login` устанавливает cookie `lend_hotel_admin_session`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` в production, срок действия 8 часов. В cookie лежит подписанный HMAC-SHA256 токен с логином и отпечатком хеша пароля; сервер проверяет подпись, срок действия и соответствие текущим `ADMIN_LOGIN` / `ADMIN_PASSWORD_HASH`. Выход `POST /api/admin/logout` очищает cookie.
- `src/proxy.ts` делает ранние редиректы: неавторизованный посетитель `/admin` перенаправляется на `/admin/login`, авторизованный на `/admin/login` — на `/admin`. Это только UX-слой: страницы `/admin` и `/admin/login` самостоятельно проверяют сессию в Server Components, а каждый административный Route Handler проверяет её заново. Страницы `/admin` и ответы API не индексируются (`X-Robots-Tag: noindex, nofollow, noarchive`, `no-store`).
- Все изменяющие административные запросы (`login`, `logout`, `cancel`) проходят проверку источника (`Origin` / `Referer` / `Sec-Fetch-Site`; при недопустимом источнике — `403 FORBIDDEN_ORIGIN`), а также rate limiting в памяти процесса:

  | Эндпоинт | Метод и доступ | Тело / параметры | Успешный ответ | Лимит с IP (общий на процесс) |
  |---|---|---|---|---|
  | `/api/admin/login` | `POST`, без сессии | `{ login, password }` | `200` `{ authenticated: true, expiresAt }` + `Set-Cookie` | 8 за 10 мин (60 за 10 мин) |
  | `/api/admin/logout` | `POST`, нужна сессия | нет | `200` `{ loggedOut: true }` + очистка cookie | 30 за 10 мин (120 за 10 мин) |
  | `/api/admin/bookings` | `GET`, нужна сессия | `?status=confirmed\|cancelled&roomId=<id>` (необязательно) | `200` `{ bookings: AdminBooking[] }` | 120 за мин (600 за мин) |
  | `/api/admin/bookings/cancel` | `POST`, нужна сессия | `{ bookingId, adminNote? }` | `200` `{ booking: AdminBooking }` со статусом `cancelled` | 30 за 10 мин (120 за 10 мин) |

- Без валидной сессии административные Route Handlers отвечают `401 UNAUTHORIZED`; неверный логин или пароль — `401 INVALID_CREDENTIALS`; ошибки валидации — `400 VALIDATION_ERROR` с текстами по полям. `adminNote` — необязательная строка до 1000 символов после нормализации переводов строк и обрезки пробелов; управляющие символы запрещены. При отмене Apps Script меняет статус в Google Sheets на `cancelled` и только при переданном `adminNote` обновляет заметку; отменённая бронь не блокирует даты, а её пересечения не учитываются.
- Административный список и отмена возвращают данные гостя (имя, телефон, email) только в ответах защищённых административных эндпоинтов. Публичные `/api/availability`, `/api/bookings` и публичные страницы персональные данные не возвращают, а логи сервера содержат только коды ошибок без PII.
- Панель `/admin`: фильтры по статусу и домику, обновление списка, карточки броней с контактами гостя и заметкой администратора, встроенное подтверждение отмены с необязательным комментарием, выход. Неавторизованный посетитель перенаправляется на `/admin/login`. Восстановить отменённую бронь из панели нельзя.

### Как работают темы

- `THEME_MODE=AUTO` — тема определяется по датам. Если `NEW_YEAR_STARTS_AT` и `NEW_YEAR_ENDS_AT` заданы корректно, используется полуинтервал `[NEW_YEAR_STARTS_AT, NEW_YEAR_ENDS_AT)`. Если они не заданы или некорректны, действует повторяющийся сезон: с 1 декабря 00:00 до 15 января 00:00 по `HOTEL_TIMEZONE`.
- `THEME_MODE=NORMAL` и `THEME_MODE=NEW_YEAR` — принудительные режимы. Переключатель темы для посетителя скрыт, `localStorage` не используется.
- В `AUTO` посетитель может переключить оформление кнопкой в шапке (на мобильных — в меню). Выбор сохраняется в `localStorage` под ключом `forest-hotel-theme`. Если выбранная тема совпадает с темой по дате, ручной выбор сбрасывается, и тема снова следует сезону.
- Тема применяется inline-скриптом в `<head>` до первой отрисовки: без вспышки неправильной темы, в том числе для сохранённого выбора. Актуальная дата в `AUTO` вычисляется на клиенте при загрузке, поэтому статическая сборка не «застывает» на теме дня сборки.
- Снегопад (20 лёгких CSS-снежинок) показывается только в новогодней теме и полностью отключается при `prefers-reduced-motion: reduce`.
- В новогодней теме также есть гирлянда в шапке (на мобильных меньше лампочек), тёплое свечение кнопок и карточек, морозный фон на CSS-градиентах и еловые веточки в разделителях-цитатах. Гирлянда и веточки — декоративные (`aria-hidden`, `pointer-events: none`); при `prefers-reduced-motion: reduce` лампочки статичны, снег скрыт.
- Настройки темы задаются только через `.env.local` и деплой; редактирования из админки нет, потому что для него нет постоянного хранилища настроек.

### Анимации и доступность

- `src/components/motion/Reveal.tsx` — прогрессивное появление секций и карточек при прокрутке: один общий `IntersectionObserver` на страницу, после первого появления элемент отписывается; состояние переключается атрибутом `data-reveal-state` (`pending` → `revealed`), анимируются только `opacity` и `transform` в CSS. В серверном HTML и без JavaScript контент видим сразу; блоки, уже находящиеся в первом экране при загрузке, не скрываются, поэтому нет мигания после гидратации.
- `src/components/motion/ParallaxLayer.tsx` — лёгкий parallax фонового изображения первого экрана: смещение до 36 px через CSS-переменную, расчёт в `requestAnimationFrame` по пассивному `scroll` и `resize`, без GSAP и других библиотек. Слой статично увеличен (`scale: 1.12`), чтобы при смещении не появлялись зазоры по краям.
- В первом экране главной текст появляется короткой CSS-анимацией `hero-rise`; карточки домиков, преимуществ и решений плавно приподнимаются при наведении (`.card-lift`, только при `hover: hover`), фотографии в карточках слегка увеличиваются.
- При `prefers-reduced-motion: reduce` появление блоков, parallax, вход hero, подъём карточек и плавная прокрутка отключены (CSS-правила не применяются, JS не включает parallax и не прячет блоки); снегопад скрыт, гирлянда статична. Контент и ссылки доступны сразу, формы и навигация анимациями не блокируются.
- Анимации применяются к публичным страницам; форма бронирования и админ-панель в reveal-анимации не оборачиваются.

### Google Sheets и Apps Script

- Код Google Apps Script Web App лежит в [`google-apps-script/Code.gs`](./google-apps-script/Code.gs), пошаговая настройка и контракт запросов — в [`google-apps-script/README.md`](./google-apps-script/README.md).
- Единственный лист для бронирований — `Bookings` с колонками `bookingId`, `createdAt`, `roomId`, `checkIn`, `checkOut`, `guestCount`, `guestName`, `guestPhone`, `guestEmail`, `totalPrice`, `status`, `adminNote`. Другие данные в Google Sheets не хранятся.
- Запросы к Apps Script подписываются HMAC-SHA256 общим секретом `APPS_SCRIPT_SIGNING_SECRET`; дополнительно проверяются метка времени и одноразовый `nonce`. URL и секрет доступны только серверному коду Next.js.
- Создание и смена статуса брони выполняются под `LockService`: лист перечитывается внутри блокировки, проверяются пересечения по `[checkIn, checkOut)` и только затем выполняется запись.
- Каталог, цены и вместимость в Apps Script не дублируются: их проверяет серверный код Next.js до отправки запроса, а `totalPrice` рассчитывается на сервере по данным проекта.
- Форма `/booking` обращается только к серверным Route Handlers Next.js; браузер не обращается к Apps Script напрямую. Подтверждение показывается только после ответа `success: true` с записью в таблицу.

## Деплой на Netlify

Проект деплоится на [Netlify](https://www.netlify.com/) без изменений кода: официальный Next.js-адаптер Netlify (adapter v5) поддерживает App Router, Route Handlers, Cache Components, `next/image` и middleware/`proxy.ts`. Дополнительные зависимости и `netlify.toml` для базового деплоя не нужны.

1. Запушьте репозиторий на GitHub/GitLab/Bitbucket и подключите его в Netlify (либо соберите через Netlify CLI). Netlify сам определит Next.js: команда сборки `next build`, каталог публикации `.next`.
2. Версия Node задаётся файлом [`.nvmrc`](./.nvmrc) (`24`). Netlify по умолчанию использует Node 24; при необходимости версию можно переопределить переменной `NODE_VERSION`.
3. Задайте переменные окружения в настройках сайта (Project → Environment variables): перенесите все переменные из [`.env.example`](./.env.example) и заполните реальными значениями. Файл `.env.local` в репозиторий не попадает (он в `.gitignore`) — секреты задаются только в панели Netlify.
   - `NEXT_PUBLIC_SITE_URL` — боевой адрес на Netlify (например, `https://<site>.netlify.app`). От него зависят canonical/OG-метаданные и серверная проверка источника запросов.
   - `APPS_SCRIPT_URL` и `APPS_SCRIPT_SIGNING_SECRET` должны совпадать с развёрнутым Apps Script.
   - `ADMIN_PASSWORD_HASH` сгенерируйте локально командой `npm run admin:hash-password`.
4. После первой сборки проверьте: открываются публичные страницы и каталог, работает проверка доступности и запись брони, вход администратора на `/admin/login`.

Замечания для serverless-окружения:

- Rate limiting реализован в памяти процесса, поэтому на Netlify он действует «best-effort» и не общий между инстансами. Защита от пересекающихся активных броней сохраняется — её обеспечивает `LockService` в Apps Script.
- Middleware/`proxy.ts` на Netlify выполняется через Edge Functions; защита `/admin` от этого не зависит, потому что каждая страница и каждый административный Route Handler самостоятельно проверяют сессию.
- Демонстрационные фото из `public/images/` отдаются как есть и оптимизируются через Netlify Image CDN.

## Серверное API и бронирование

Оба публичных эндпоинта принимают только `POST` с `Content-Type: application/json`, не кэшируются (`Cache-Control: no-store`), ограничены по размеру тела (16 КБ) и не возвращают персональные данные гостя. Формат ответа единый: `{ "success": true, "data": ... }` или `{ "success": false, "error": { "code", "message", "fields"? } }`.

| Эндпоинт | Тело запроса | Успешный ответ | Назначение |
|---|---|---|---|
| `POST /api/availability` | `{ roomId, checkIn, checkOut }` | `{ roomId, checkIn, checkOut, nights, pricePerNight, totalPrice, available }` | Проверка дат и расчёт стоимости; бронь не создаётся |
| `POST /api/bookings` | `{ roomId, checkIn, checkOut, guestCount, guestName, guestPhone, guestEmail, consent, website }` | `201`: `{ bookingId, status: "confirmed", roomId, checkIn, checkOut, nights, guestCount, pricePerNight, totalPrice }` | Создание брони после повторной проверки доступности под `LockService` |

Правила серверной проверки:

- `roomId` и цена берутся только из [`src/data/rooms.ts`](./src/data/rooms.ts); цена из браузера не принимается;
- даты — строго `ГГГГ-ММ-ДД`, заезд не в прошлом по часовому поясу `HOTEL_TIMEZONE`, выезд позже заезда; интервал проживания — `[checkIn, checkOut)`;
- количество гостей — целое число в пределах вместимости выбранного домика; имя, телефон, email и согласие проверяются на сервере по тем же правилам, что и в Apps Script;
- `DATES_UNAVAILABLE` возвращается с кодом `409`, ошибки валидации — `400` с текстами по полям; ошибки сети, таймаута или некорректный ответ Apps Script не приводят к подтверждению брони;
- защита от спама: honeypot-поле `website` (должно быть пустым) и rate limiting в памяти процесса — для `/api/availability` 20 запросов в минуту с IP (общий предел 180/мин), для `/api/bookings` 6 запросов за 10 минут с IP (общий предел 60/10 мин). Лимитер хранит хеши IP с случайной солью, сбрасывается при перезапуске и действует в пределах одного экземпляра приложения; при горизонтальном масштабировании нужен общий лимитер или ограничения на reverse proxy;
- подпись запросов к Apps Script: JSON payload перед подписью экранирует не-ASCII символы в `\uXXXX`, чтобы Node.js и Apps Script одинаково считали HMAC для кириллицы. Подробности — в [`google-apps-script/README.md`](./google-apps-script/README.md).

Форма на `/booking` поддерживает выбор домика (в том числе с параметром `?room=<slug>` со страниц каталога), проверку доступности и стоимости, состояния загрузки, ошибки по полям, общее предупреждение при занятых датах и экран подтверждения с номером брони. Онлайн-оплата не предусмотрена.

## Тестирование

- `npm test` запускает юнит-тесты на встроенном раннере Node (`node:test`) через `tsx`, который читает `tsconfig` и разрешает алиас `@/`. Тесты лежат рядом с модулями и имеют суффикс `*.test.ts`.
- Покрыто: строгий разбор дат и расчёт ночей (`date-only`), правила дат/гостей/контактов (`validators`), расчёт стоимости, вместимость и разбор запросов (`validation`), каноническая строка подписи и экранирование не-ASCII + разбор ответов Apps Script (`apps-script/client`), scrypt-хеш и проверка логина/пароля (`admin/config`), HMAC-подпись и срок действия сессии (`admin/token`), заголовки JSON-ответов и лимит тела (`api/http`), проверка источника (`api/origin`), скользящее окно rate limiting (`api/rate-limit`).
- Тесты не ходят в сеть и не трогают реальный Apps Script: `fetch` и переменные окружения подменяются внутри самих тестов.
- Дополнительно бизнес-логика и безопасность проверялись живыми HTTP-запросами к production-сборке: валидация полей и статусы `400/415`, ограничение частоты (`429`), honeypot, отсутствие персональных данных в публичных ответах, `401`/`403` и `noindex` для `/admin`; плюс прогон Lighthouse по всем публичным страницам.

## Структура проекта

```text
google-apps-script/
  Code.gs               # Web App: лист Bookings, подпись, LockService
  README.md             # настройка, контракт запросов, коды ошибок
public/
  images/stock/         # демонстрационные фото и CREDITS.md
src/
  app/
    layout.tsx          # корневой layout, шрифты, метаданные
    page.tsx            # главная: лендинг лесного отеля
    not-found.tsx       # страница 404
    globals.css         # Tailwind, дизайн-токены, базовые стили
    rooms/page.tsx      # каталог домиков
    rooms/[slug]/page.tsx # страница домика
    booking/page.tsx    # страница бронирования и форма
    contacts/page.tsx   # контакты без выдуманных данных
    privacy/page.tsx    # демонстрационная политика конфиденциальности
    admin/
      page.tsx          # защищённая панель администратора (список и отмена броней)
      login/page.tsx    # вход администратора
    api/
      availability/route.ts # публичная проверка доступности и стоимости
      bookings/route.ts     # публичное создание брони
      admin/
        login/route.ts          # вход, установка сессионной cookie
        logout/route.ts         # выход, очистка cookie
        bookings/route.ts       # список броней (только с сессией)
        bookings/cancel/route.ts # отмена брони (только с сессией)
  components/
    layout/             # SkipLink, Header, MobileNav, Footer, Brand
    home/               # секции лендинга и QuoteBreak
    rooms/              # RoomCard
    booking/            # BookingForm и skeleton формы
    admin/              # AdminLoginForm, AdminDashboard, skeleton, клиент API
    motion/             # Reveal, ParallaxLayer (лёгкие анимации и parallax)
    theme/              # ThemeSwitcher, Snowfall, Garland, FirBranch
    ui/                 # Button, Field, Input, Textarea, Select, Checkbox,
                        # Alert, Card, Badge, Spinner, Container, Section, icons
  data/
    site.ts             # название, описание, навигация
    landing.ts          # тексты и изображения лендинга
    rooms.ts            # типизированный каталог домиков
  lib/
    admin/
      constants.ts      # имя cookie и срок действия сессии (8 часов)
      config.ts         # чтение env, разбор и проверка scrypt-хеша, вход
      token.ts          # HMAC-подписанный токен сессии и его проверка
      session.ts        # cookie сессии, getAdminSession, 401-ответ
      validation.ts     # серверная валидация входа, фильтров и отмены
      booking-dto.ts    # строгий DTO брони для админ-API
      service.ts        # бизнес-логика списка и отмены броней
      route-errors.ts   # безопасные ответы при ошибках Apps Script (без PII)
      types.ts          # типы админ-API
    api/
      http.ts           # JSON-ответы, лимит тела, разбор запроса
      origin.ts         # проверка источника изменяющих запросов
      rate-limit.ts     # rate limiting в памяти процесса
    apps-script/
      client.ts         # подписанные запросы к Apps Script, проверка ответов
    booking/
      types.ts          # общие типы API и формы
      date-only.ts      # строгий разбор дат и часовой пояс отеля
      validators.ts     # общие валидаторы дат и контактов
      validation.ts     # серверная проверка запроса и расчёт стоимости
      service.ts        # бизнес-логика доступности и создания брони
      route-errors.ts   # безопасные ответы при ошибках Apps Script
      time.ts           # текущая дата отеля по HOTEL_TIMEZONE
    cn.ts               # объединение CSS-классов
    format.ts           # форматирование цен, дат и склонений
    timezone.ts         # чтение и проверка HOTEL_TIMEZONE
    theme/
      config.ts         # серверное чтение env и правило AUTO
      shared.ts         # типы, ключ localStorage, вычисление темы по дате
      boot-script.ts    # inline-скрипт темы для <head>
  proxy.ts              # ранние редиректы /admin ↔ /admin/login и noindex-заголовки
scripts/
  hash-admin-password.mjs # генерация ADMIN_PASSWORD_HASH (scrypt)
  # юнит-тесты лежат рядом с модулями: src/lib/**/*.test.ts
```

## Архитектурные ограничения

- Единственное внешнее хранилище бронирований — Google Sheets (лист `Bookings`), без дополнительной базы данных.
- Браузер не обращается к Apps Script напрямую: только через серверные Route Handlers Next.js.
- Каталог, цены, тексты и настройки хранятся в типизированных данных проекта, а не в Google Sheets.
- Онлайн-оплата в первую версию не входит.
- Не используются Supabase, Firebase, PostgreSQL, MySQL, MongoDB и аналоги.
- Секреты не попадают в клиентский код и логи.
- Демонстрационные данные должны быть явно обозначены; вымышленные отзывы, адреса, телефоны и цены не добавляются.

## Следующие этапы

1. Подготовка демонстрационной/production-сборки: замена демонстрационных фото и текстов на реальные данные отеля, финальная приёмка. Порядок деплоя — в разделе «Деплой на Netlify».
