# Чек-лист разработки MCP-сервера

Начни с [карты точек входа и команд](packages/servers/README.md).
За основу бери [Wiki](packages/servers/yandex-wiki/), для матрицы — [Tracker](packages/servers/yandex-tracker/).

## 1. Пакет

- [ ] Создай `packages/servers/<имя>` с именем `@fractalizer/mcp-server-<имя>`.
  Сверь [package.json](packages/servers/yandex-wiki/package.json), [tsconfig](packages/servers/yandex-wiki/tsconfig.json),
  конфиги тестов, скриптов, ESLint и Vitest. Обнови lock-файл из корня.
- [ ] Раздели библиотечный `src/index.ts` без запуска процесса, `src/server.ts` с вызовом
  `runStdioServer` и CLI. Используй [defineServerConfig](packages/servers/yandex-wiki/tsup.config.ts).
  Проверь `exports`, `types`, `bin`, `files` и зависимости времени выполнения. `mcp-dev-client` — только для разработки.
- [ ] В README укажи установку, обязательные переменные, инструменты и побочные эффекты.

## 2. Конфигурация

- [ ] Задай уникальный `MCP_TOOL_PREFIX` с завершающим `_` в `src/constants.ts`.
  Добавь [ping](packages/servers/yandex-wiki/src/tools/ping.metadata.ts) в корень `src/tools/`:
  `SYSTEM`, `health`, `CRITICAL`, без записи и запроса согласия.
- [ ] В `src/config/` оставь авторизацию, значения по умолчанию, ограничения и сообщения сервера.
  Общие проверки чисел и путей логов бери из infrastructure. Выводи диагностику в stderr.

## 3. Инструмент

- [ ] По [примеру get_issues](packages/servers/yandex-tracker/src/tools/api/issues/get/)
  раздели `*.schema.ts`, `*.metadata.ts`, `*.tool.ts` и реэкспорты.
  Задай `METADATA`: имя через `buildToolName`, категорию, описание, теги, приоритет,
  `outputSchema`, аннотации, `redactionAllowlist` и согласие для записи и удаления.
- [ ] Для обычного входа используй [ValidatedTool](packages/framework/core/src/tools/base/validated-tool.ts).
  `getParamsSchema()` оставь методом прототипа для проверки регистрации. В `executeValidated`
  принимай `ToolInput` от этой схемы с применёнными преобразованиями и значениями по умолчанию.
  Для особого порядка проверок (raw API, ping) сверь реализацию на `BaseTool`.

## 4. Чтение

- [ ] Для выборки полей используй `FieldsSchema` и `ResponseFieldFilter`. Сохрани
  идентификаторы, проверь предупреждения о полях без значений и частичный успех batch.
  Не возвращай `fieldsReturned` — см. [проверку схем](scripts/check-tool-contract-ratchet.ts).

## 5. Доступ

- [ ] Разбирай `DISABLED_TOOL_GROUPS` через `parseCategoryFilter` из core. По умолчанию
  доступны все группы. Сверяй имена с метаданными: опечатка в имени группы не ограничивает доступ.
  Проверь, что выключенная группа скрыта в `tools/list` и недоступна через `tools/call`.

## 6. Регистрация

- [ ] Добавь классы в `TOOL_CLASSES` и `OPERATION_CLASSES` в [definitions](packages/servers/yandex-wiki/src/composition-root/definitions/).
  В [контейнере](packages/servers/yandex-wiki/src/composition-root/container.ts) используй `bindOperationClasses`
  с локальной фабрикой. Класс и символ должны давать один экземпляр операции в пределах контейнера.
  Проверь отказ при совпадении публичных имён инструментов.

## 7. Smoke и протокол

- [ ] `test:smoke` — [контракты](packages/servers/yandex-tracker/tests/smoke/): запуск,
  DI, определения всех инструментов, схемы входа и выхода, выполнение с подставным HTTP и ошибки.
- [ ] После сборки подключи [общую оснастку](packages/servers/scripts/mcp-wire-harness/):
  [test:smoke:server](packages/servers/yandex-wiki/scripts/smoke-test-server.ts) запускает CJS
  с фиктивными данными, проверяет ping в каталоге и идентичность повторных `tools/list`.
  [test:raw-wire](packages/servers/yandex-wiki/scripts/raw-wire-test.ts) проверяет JSON-RPC
  без SDK-клиента, согласование версий, ошибки и сбои транспорта.

## 8. Обязательные проверки

### 8.1 Команды

- [ ] Сверь скрипты с [workspace-checks.ts](scripts/workspace-checks.ts), [Turbo](turbo.json)
  и [обоими режимами валидации](scripts/validate.sh). Проверь типы исходников, тестов и скриптов.

### 8.2 Покрытие кода

- [ ] Подключи [общий Vitest](vitest.shared.ts) и `test:coverage` (`vitest run --coverage`).
  Сохрани V8, пороги и охват `src/**/*.ts` без дополнительных исключений.

### 8.3 validate-tool-registration.ts

- [ ] В [validate:tools](packages/servers/yandex-wiki/scripts/validate-tool-registration.ts)
  сначала выведи заголовок проверки регистрации. Сверь классы, метаданные и `getParamsSchema()`.
  Вызови `validateRedactionAllowlist(TOOL_CLASSES)` и заверши скрипт с ошибкой при расхождении.
  Проверка видит только имена параметров. Безопасность разрешённых значений проверь
  [отдельным тестом](packages/servers/yandex-tracker/tests/smoke/tool-redaction-allowlist.smoke.test.ts).

### 8.4 Матрица инструментов

- [ ] С первого инструмента добавь [генератор](packages/servers/yandex-tracker/scripts/build-coverage-matrix.ts),
  `coverage:matrix` для обновления и `coverage:check` (`tsx scripts/build-coverage-matrix.ts --check`).
  Закоммить `tests/COVERAGE_MATRIX.md`. Исключение Wiki действует до появления матрицы, генератора или `coverage:check`.
- [ ] Сверяй строки с реестром. Поддержи [проверку отказа](scripts/check-matrix-rejection.ts)
  на копии без строки: код 1, `coverage:check: <путь>` в stderr, файл не изменён.
  Список пробелов в `tests/coverage-exceptions/` только сокращай. В `inputs` Turbo включи
  все доказательства покрытия, включая реестры, тесты и отчёты живых прогонов.

## 9. API

- [ ] Сохрани публичный фасад. HTTP-вызов помести в операцию, координацию и batch — в сервис,
  если они нужны. Простое делегирование смотри в [фасаде Tracker](packages/servers/yandex-tracker/src/tracker_api/facade/yandex-tracker.facade.ts).

## 10. CLI

- [ ] Подключи `registerStandardCommands` из `@fractalizer/mcp-cli` по [примеру Wiki](packages/servers/yandex-wiki/src/cli/bin/mcp-connect.ts).
  Реестр клиентов и поиск бандла общие. Передай расположение вызывающего сервера,
  локальные промпты, сериализацию без токена, конфигурацию запуска и проверки `doctor`.
  Проверь `--help`, `list`, `validate`, `doctor` и коды выхода в изолированном HOME.

## 11. Приёмка

- [ ] Проверь [семь свойств инструмента](packages/servers/TESTING_STRATEGY.md).
  Через `tools:batch` прогони нормальный, граничный и ошибочный ввод. Для живой записи
  ограничь область песочницей, подтверди эффект независимым чтением и убери только данные прогона.
- [ ] Из корня выполни `npm run validate:quiet`. Для отдельной проверки поставки после сборки —
  `node --import tsx scripts/prepare-release.ts` без публикации.

## 12. Выпуск

- [ ] Для каждого публичного сервера добавь [wrapper](packages/wrappers/mcp-server-yandex-wiki/)
  `packages/wrappers/mcp-server-<имя>` с зависимостью на scoped-пакет и одноимённым `bin`,
  запускающим его CJS. Подключи `build:mcpb`, [manifest.template.json](packages/servers/yandex-wiki/manifest.template.json)
  и `.mcpbignore`. Имя расширения уникально, `server.entry_point` совпадает с `bin` сервера.
- [ ] Зарегистрируй оба пакета в [Release Please](release-please-config.json) и
  [манифесте](.release-please-manifest.json), добавь компоненты в `linked-versions`.
  Отдельные GitHub Releases отключи через `skip-github-release`. [Проверка состава](scripts/release-packages.ts)
  исключает только явно приватные пакеты. [Подготовка](scripts/prepare-release.ts) проверяет
  `npm pack` у внешнего потребителя и запуск распакованного MCPB без `node_modules`.
- [ ] Единственный издатель — [GitHub Actions](.github/workflows/release.yml). Для обоих пакетов
  настрой на npm Trusted Publisher: репозиторий `FractalizeR/mcp_servers`, workflow `release.yml`,
  environment `npm-publish` (OIDC). Сохрани имя workflow.
- [ ] После слияния релизного PR в `main` проверь корневой тег `v<версия>` и SHA Release Please.
  Workflow валидирует тег, публикует проверенные npm-архивы в порядке зависимостей,
  затем прикрепляет MCPB к GitHub Release. При сбое повтори только упавшие jobs исходного запуска.
