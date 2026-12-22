# MCP-серверы

[Яндекс Трекер](./yandex-tracker/README.md) и [Яндекс Вики](./yandex-wiki/README.md)
используют Node.js 26+, MCP SDK v2 (`@modelcontextprotocol/server`) и пакеты `@fractalizer/mcp-*`.
Перед добавлением сервера открой [чек-лист](../../MCP_SERVER_CHECKLIST.md),
перед изменением инструмента — [стратегию тестирования](./TESTING_STRATEGY.md).

## Сборка и запуск

Из корня после `npm ci`: `npm run build` собирает зависимости и серверы через Turbo.
Для одного сервера с зависимостями: `npm run build -- --filter=@fractalizer/mcp-server-yandex-wiki`.

В пакете `build` очищает `dist`, запускает `tsc -b`, затем `build:bundle`.
[Общий конфиг tsup](./tsup.config.base.ts) сохраняет вывод TypeScript и создаёт
`dist/package.json` для разрешения внутренних `#`-импортов.

| Точка входа на примере Wiki | Результат |
|---|---|
| [src/index.ts](./yandex-wiki/src/index.ts) | ESM-библиотека `dist/index.js` и типы `dist/index.d.ts`; импорт не запускает stdio |
| [src/server.ts](./yandex-wiki/src/server.ts) | `runStdioServer` из core; автономный `dist/yandex-wiki.bundle.cjs` включает SDK и framework |
| [src/cli/bin/mcp-connect.ts](./yandex-wiki/src/cli/bin/mcp-connect.ts) | ESM `dist/cli/bin/mcp-connect.js`; `@fractalizer/mcp-cli` и `commander` нужны при запуске |

## Команды из каталога сервера

- `npm run dev` — собрать и запустить stdio с настройками из окружения.
- `npm run mcp:list`, `npm run mcp:status`, `npm run mcp:connect`, `npm run mcp:disconnect`
  — управление подключениями. После сборки: `node dist/cli/bin/mcp-connect.js validate`
  или `node dist/cli/bin/mcp-connect.js doctor`. Установленные CLI: `mcp-tracker-connect` и `mcp-wiki-connect`.
- `npm run tools:list`, `npm run tools:call -- <имя> '<JSON>'`, `npm run tools:batch -- calls.jsonl`
  — [mcp-dev](../framework/dev-client/README.md). Проверь адрес API и учётную запись:
  вызовы могут затронуть реальные данные. Запись по умолчанию заблокирована.
- `npm run validate:tools` — регистрация; `npm run test:smoke` — контракты;
  после сборки `npm run test:smoke:server` и `npm run test:raw-wire` — отдельный процесс и JSON-RPC.
- `npm run build:mcpb` — собрать расширение из шаблона манифеста.

## Проверка и выпуск

Из корня `npm run validate:quiet` проверяет [обязательные команды](../../scripts/workspace-checks.ts),
покрытие V8, матрицу инструментов (для каждого нового сервера с первого инструмента),
установку npm-архивов вне workspace и автономный запуск MCPB. Публикации при этом нет.

Единственный издатель — [GitHub Actions](../../.github/workflows/release.yml).
Регистрация сервера, wrapper и MCPB в Release Please и настройка npm Trusted Publisher —
в [чек-листе выпуска](../../MCP_SERVER_CHECKLIST.md#12-выпуск).
