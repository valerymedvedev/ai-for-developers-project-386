# Запись на звонок

[![hexlet-check](https://github.com/valerymedvedev/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/valerymedvedev/ai-for-developers-project-386/actions)

Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers) по созданию сервиса бронирования звонков. С главной страницы гость переходит в каталог типов встреч. На первом запуске приложение добавляет «Знакомство» и «Консультацию». В разделе [«Владельцу»](http://localhost:5173/owner) можно создать тип встречи без входа через форму или отправить `POST /api/meeting-types`. Новый тип сразу доступен гостям. Гость выбирает тип встречи, дату и время в календаре. Выбор показывает точное время встречи без резервирования. Чтобы подтвердить запись, нажмите «Продолжить» и введите вымышленные имя и email. В демо нет авторизации, контакты предназначены для публичного расписания. Если слот уже занят, выберите другое время. Введённые контакты сохранятся. Сценарий ниже описывает целевое приложение.

## Запуск

Установите [mise](https://mise.jdx.dev/getting-started.html), затем в корне репозитория выполните:

```sh
mise trust
mise install
mise run setup
mise run dev
```

Фронтенд доступен на http://localhost:5173, API — на http://127.0.0.1:3000/api/health. Команды `mise daemons status` и `mise daemons stop` показывают состояние серверов и останавливают их.

| Команда | Назначение |
| --- | --- |
| `mise run generate` | TypeSpec → OpenAPI → SDK и серверный код |
| `mise run lint` | Проверка исходников, форматирования и workflow |
| `mise run typecheck` | Проверка типов |
| `mise run test` | Компоненты, SQLite, HTTP и контракт |
| `mise run check` | Генерация, линтеры, проверка типов и тесты |
| `mise run build` | Сборка приложений |
| `mise run test-e2e` | Сборка и Playwright на временной SQLite |
| `mise run test-docker` | Сборка образа, HTTP и сохранность каталога после пересоздания контейнера |
| `mise run check-all` | Последовательно check, test-e2e и test-docker |

Перед первым браузерным тестом выполните `mise exec -- npx playwright install chromium`. Для установленного Google Chrome можно использовать `PLAYWRIGHT_CHANNEL=chrome mise run test-e2e`. В GitHub Actions на push и pull_request после check параллельно запускаются e2e и docker.

[Каталог](http://localhost:5173/booking) использует [GET /api/meeting-types](http://127.0.0.1:3000/api/meeting-types). После выбора типа календарь загружает [доступность](http://127.0.0.1:3000/api/meeting-types/consultation/availability) за 14 дней, начиная с завтрашнего дня по Москве. Данные обновляются при выборе даты или типа. Запросы можно выполнить в [Swagger UI](http://127.0.0.1:3000/api/docs). [OpenAPI JSON](http://127.0.0.1:3000/api/openapi.json) генерируется из `contract/main.tsp`. При отсутствии или повреждении схемы выполните `mise run generate` и перезапустите сервер.

Для создания записи отправьте `POST /api/bookings` с заголовком `Idempotency-Key` (UUID v4) и полями `meetingTypeId`, `startAt` из доступного слота, `guestName` и `guestEmail`. Сервер сам вычисляет окончание. Повтор с теми же данными и ключом возвращает исходный ответ `201`. Изменённые данные с тем же ключом дают `409 IDEMPOTENCY_KEY_REUSED`, пересечение с другой записью — `409 SLOT_TAKEN`. Проверку конкуренции на двух рабочих потоках с одной базой запускает `mise run test-e2e`.

В режиме разработки база SQLite находится в `apps/api/calendar.sqlite`. Задайте `DATABASE_PATH`, чтобы изменить путь. При перезапуске существующий каталог сохраняется, даже если он пуст.

## Запуск в Docker

```sh
docker compose up --build -d --wait
```

Откройте http://localhost:3000. Задайте `CALENDAR_PORT`, если порт 3000 занят. Java и генераторы нужны только при сборке. Команда `docker compose down` останавливает приложение и сохраняет каталог в именованном томе `calendar-data`. Удаление тома уничтожит данные. Автоматических резервных копий нет.

## Целевой сценарий

1. Владелец создаёт тип встречи, например «Знакомство», указывает описание и длительность 30 минут.
2. Гость выбирает этот тип, открывает календарь на ближайшие 14 дней и выбирает свободные дату и время.
3. Гость вводит имя и email, затем подтверждает запись.
4. Владелец открывает «Предстоящие встречи» и видит новую запись в общем списке.

Демо открыто всем. Имя и email видны в списке встреч, поэтому используйте вымышленные данные. Время отображается по Москве. Бронируемые интервалы не пересекаются даже между разными типами встреч.

Подробности описаны в [спецификации](SPECIFICATION.md). Сценарий можно посмотреть на [скриншотах](docs/img/) и в [видео](docs/video/calendar_all.webm).

Автоматическую проверку учебного проекта запускает [workflow Хекслета](.github/workflows/hexlet-check.yml).

## Выпуск

После push в `master` [Release Please](.github/workflows/release-please.yml) открывает или обновляет один PR для всего приложения. В настройках Actions репозитория включена опция **Allow GitHub Actions to create and approve pull requests**. Бот использует `GITHUB_TOKEN`. PR проверяет и сливает сопровождающий.

Для коммитов с префиксом `COL-5:` повторите заголовок без префикса после пустой строки. Сохраните эту строку и при squash. Пример команды

```sh
git commit -m 'COL-5: feat: show meeting types (#12)' -m 'feat: show meeting types (#12)'
```

Первый выпуск — `0.1.0`. До него `version.txt` содержит `0.0.0`, а манифест пуст. Далее `fix` повышает patch, `feat` и несовместимые изменения до 1.0 повышают minor. Коммиты `docs`, `test` и `chore` сами по себе выпуск не запускают.

1. При запросе GitHub нажмите **Approve workflows to run**. После обновлений PR проверьте CI на последнем коммите.
2. Сверьте [журнал изменений](CHANGELOG.md), `version.txt` и `.release-please-manifest.json`. В первом выпуске должна быть запись `show meeting types`.
3. Вручную слейте PR. Проверьте тег с префиксом `v` и описание GitHub Release. Повторный запуск **Release Please** на `master` без новых изменений не создаёт второй выпуск.
