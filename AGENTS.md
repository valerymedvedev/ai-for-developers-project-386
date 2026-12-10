# Инструкции для агента

- React/Vite находится в `apps/web`, NestJS — в `apps/api`, TypeSpec — в `contract`.
- Установка, запуск, тесты и линтер описаны в [README.md](README.md). Перед коммитом запускай `mise run check`.
- Используй Conventional Commits, например `feat: add meeting types` или `fix: handle booking conflicts`.
- Меняй API в TypeSpec и регенерируй OpenAPI, SDK и серверный код. Бизнес-логика находится вне сгенерированных файлов.
- Требования находятся в [SPECIFICATION.md](SPECIFICATION.md), решения — в [DECISIONS.md](DECISIONS.md). При пересмотре решения добавляй новую строку со ссылкой на исходный ID.
- Сохраняй workflow Хекслета.
