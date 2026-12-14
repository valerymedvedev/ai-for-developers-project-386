# Запись на звонок

[![hexlet-check](https://github.com/valerymedvedev/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/valerymedvedev/ai-for-developers-project-386/actions)

Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers) по созданию сервиса бронирования звонков. С главной страницы гость переходит в каталог типов встреч. На первом запуске приложение добавляет «Знакомство» и «Консультацию». Создание типов и запись появятся позже. Сценарий ниже описывает целевое приложение.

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

[Каталог](http://localhost:5173/booking) использует [GET /api/meeting-types](http://127.0.0.1:3000/api/meeting-types). Запросы можно выполнить в [Swagger UI](http://127.0.0.1:3000/api/docs). [OpenAPI JSON](http://127.0.0.1:3000/api/openapi.json) генерируется из `contract/main.tsp`. При отсутствии или повреждении схемы выполните `mise run generate` и перезапустите сервер.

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
