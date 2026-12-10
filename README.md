# Запись на звонок

[![hexlet-check](https://github.com/valerymedvedev/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/valerymedvedev/ai-for-developers-project-386/actions)

Учебный проект [Хекслета](https://ru.hexlet.io/programs/ai-for-developers) по созданию сервиса бронирования звонков. Каркас содержит React-интерфейс, NestJS API и проверку связи с сервером. Сценарий ниже описывает целевое приложение.

## Запуск каркаса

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
| `mise run test` | HTTP-дымовой тест |
| `mise run check` | Все проверки, та же команда в GitHub Actions |
| `mise run build` | Сборка приложений |

Для запуска в Docker:

```sh
docker build -t call-calendar .
docker run --rm -p 3000:3000 call-calendar
```

Откройте http://localhost:3000. Java используется генератором API на этапе сборки.

## Сценарий

1. Владелец создаёт тип встречи, например «Знакомство», указывает описание и длительность 30 минут.
2. Гость выбирает этот тип, открывает календарь на ближайшие 14 дней и выбирает свободные дату и время.
3. Гость вводит имя и email, затем подтверждает запись.
4. Владелец открывает «Предстоящие встречи» и видит новую запись в общем списке.

Демо открыто всем. Имя и email видны в списке встреч, поэтому используйте вымышленные данные. Время отображается по Москве. Бронируемые интервалы не пересекаются даже между разными типами встреч.

Подробности описаны в [спецификации](SPECIFICATION.md). Сценарий можно посмотреть на [скриншотах](docs/img/) и в [видео](docs/video/calendar_all.webm).

Автоматическую проверку учебного проекта запускает [workflow Хекслета](.github/workflows/hexlet-check.yml).
