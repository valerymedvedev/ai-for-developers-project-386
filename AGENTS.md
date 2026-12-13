# Инструкции для агента

React/Vite находится в `apps/web`, NestJS — в `apps/api`, контракт TypeSpec — в `contract`. В каркасе API реализует `GET /api/health`. Vite проксирует `/api` в NestJS, а Docker-контейнер обслуживает API и собранный фронтенд с одного адреса.

## Команды

- `mise run setup` — установить зависимости и Git-хуки после установки инструментов через mise.
- `mise run dev` — запустить оба сервера. `mise daemons status` и `mise daemons stop` — проверить состояние и остановить их.
- `mise run check` — регенерировать API и запустить линтеры, проверку типов и HTTP-дымовой тест. Это же вызывает GitHub Actions на каждый push.
- `mise run generate`, `mise run lint`, `mise run typecheck`, `mise run test`, `mise run build` — отдельные задачи. Адреса и команды Docker есть в [README.md](README.md).

## Правила

- Меняй контракт в TypeSpec. Регенерируй OpenAPI, клиентский SDK и серверные маршруты. Подключай реализации через `apps/api/src/app.module.ts`. Каталоги `contract/generated` и `apps/*/src/generated` содержат результаты генерации и исключены из Git.
- Используй Conventional Commits, например `feat: add meeting types` или `fix: handle booking conflicts`. Перед коммитом запускай `mise run check`.
- Сверяй требования со [спецификацией](SPECIFICATION.md). При пересмотре решения добавляй строку в [журнал](DECISIONS.md) со ссылкой на исходный ID.
- Сохраняй существующий workflow Хекслета.

## Agent skills

### Issue tracker

Задачи ведутся в GitHub Issues.
См. [issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

Используются пять стандартных меток Matt Pocock.
См. [triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

Единый предметный контекст (single-context).
См. [domain.md](docs/agents/domain.md).
