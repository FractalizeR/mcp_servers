# CLAUDE.md — Руководство для ИИ агентов (Monorepo)

**MCP Framework, Yandex Tracker и Yandex Wiki**

## 🎯 МЕТА: Правила ведения документации

**Cohesion/Coupling:** Документация рядом с кодом, который она описывает.

### Лимиты размера

Единственный источник — `scripts/validate-docs-size.ts` (константы `DOC_LIMITS`,
`PACKAGE_README_LIMITS`, `TEST_README_LIMITS`): жёсткий лимит и целевое значение
на каждый тип документа. Превышение на 10% допустимо с
`<!-- LIMIT_EXCEPTION: причина -->`. Из корня: `npm run validate:docs` для пакетов,
`npm run validate:docs:root` для корневых документов.
Типовая структура документов — [DOC_STANDARDS.md](./DOC_STANDARDS.md).

### Правила сокращения (по приоритету)

**Приоритет 1 (удаляем первым):**
- Примеры кода >10 строк → заменить ссылкой на файл
- Дублирование информации → оставить в одном месте
- Декоративные элементы (ASCII art, таблицы сравнений)

**Приоритет 2 (сокращаем):**
- Объяснения "почему" → кратко или ссылка на ARCHITECTURE.md
- Пошаговые инструкции → заменить чек-листом
- Множественные примеры → оставить 1-2 лучших

**НЕ удаляем:**
- Критические правила и требования
- Чек-листы (компактны и полезны)
- Ссылки на файлы и документацию
- Краткие примеры ≤5 строк для ясности

### Проверка лимитов

`validate:docs` входит в `npm run validate` и `validate:quiet`. Превышен жёсткий
лимит — применяй правила сокращения выше и повторяй, пока не станет зелено.

### Контекстное размещение

- `{module}/README.md` — документация модуля (НЕ `CONVENTIONS.md`)
- ❌ НЕ создавать централизованную `docs/` для модульной документации

### Когда обновлять

**Обновляй `README.md` после:**
- Добавления модуля/компонента, изменения архитектуры/API
- Добавления правил/ограничений

**НЕ обновляй при:**
- Рефакторинге без изменения API, исправлении багов, обновлении комментариев

## ⚡ ОБЯЗАТЕЛЬНО ПРОЧИТАЙ

**Перед началом работы:**
1. 📖 **Этот файл** (CLAUDE.md) — правила monorepo
2. [ARCHITECTURE.md](./ARCHITECTURE.md) — архитектура monorepo
3. [DOCS.md](./DOCS.md) — навигация по документации

Перед добавлением сервера или выпуском открой [чек-лист](./MCP_SERVER_CHECKLIST.md).
Перед правкой сервера прочитай его инструкции: [Tracker](packages/servers/yandex-tracker/CLAUDE.md)
или [Wiki](packages/servers/yandex-wiki/CLAUDE.md), а также [стратегию тестирования](packages/servers/TESTING_STRATEGY.md).

## 📦 Структура monorepo

`packages/framework/*` — переиспользуемый каркас, `packages/servers/*` — [MCP-серверы](packages/servers/README.md),
`packages/wrappers/*` — npm-обёртки для запуска без scope.

- **Infrastructure** (`@fractalizer/mcp-infrastructure`) — HTTP, кеш, логирование, async —
  [README](packages/framework/infrastructure/README.md)
- **CLI** (`@fractalizer/mcp-cli`) — управление MCP-подключениями —
  [README](packages/framework/cli/README.md)
- **Core** (`@fractalizer/mcp-core`) — BaseTool, registry, система типов —
  [README](packages/framework/core/README.md)
- **Dev-client** (`@fractalizer/mcp-dev-client`) — вызов инструментов из терминала
- **Yandex Tracker** — [README](packages/servers/yandex-tracker/README.md)
- **Yandex Wiki** — [README](packages/servers/yandex-wiki/README.md)

## 🚨 КРИТИЧЕСКИЕ ПРАВИЛА MONOREPO

### 1. Граф зависимостей (НЕ НАРУШАТЬ!)

```
core → infrastructure
dev-client → cli
servers → infrastructure, cli, core; devDependency → dev-client
```

**Правила:**
- ❌ **НЕЛЬЗЯ** обратные зависимости (infrastructure → core)
- ❌ **НЕЛЬЗЯ** импорты вверх по графу
- ❌ **НЕЛЬЗЯ** импорты из yandex-tracker в framework пакеты
- ✅ **МОЖНО** добавлять зависимости вниз по графу

**Проверка:** `npm run depcruise` (в корне) валидирует граф

### 2. Импорты между пакетами

**✅ Используй npm package names:**
```typescript
import { BaseTool } from '@fractalizer/mcp-core';
import { HttpClient } from '@fractalizer/mcp-infrastructure';
```

**❌ НЕ используй:**
```typescript
import { BaseTool } from '../../../core/src/tools/base/base-tool.js'; // WRONG!
import { BaseTool } from '@core/tools/base/base-tool.js';              // WRONG!
```

### 3. Внутрипакетные импорты (Node.js Subpath Imports)

**Короткие (≤2 уровня) - относительные:**
```typescript
import { validateInput } from './utils.js';
```

**Глубокие (≥3 уровня) - # префиксы:**
```typescript
import { MCP_TOOL_PREFIX } from '#constants';
import { YandexTrackerFacade } from '#tracker_api/facade/yandex-tracker.facade.js';
```

Префиксы `#` сверяй с `imports` ближайшего `package.json`.

**❌ НЕ используй @ алиасы:**
```typescript
import { Foo } from '@tracker_api/foo.js'; // WRONG! Use #tracker_api
```

**Подробности:** [ARCHITECTURE.md](./ARCHITECTURE.md) секция "Module System"

### 4. Типобезопасность

- ❌ `any` / `unknown` / `null` / `undefined` (где можно избежать)
- ✅ Явные типы для всех публичных функций и параметров
- ✅ `import type` для type-only импортов
- ✅ Strict mode во всех пакетах

### 5. Автогенерация MCP Definition из Schema

Для обычного инструмента используй `ValidatedTool`: верни Zod-схему методом `getParamsSchema()`,
обработай её выход `ToolInput` в `executeValidated`. Отдельный `*.definition.ts` не создавай.
Для raw API и ping сохраняй особый порядок проверок `BaseTool`.

### 6. Single Responsibility Principle (SRP)
- Один класс = один файл = одна ответственность
- Каждый пакет имеет чёткую границу ответственности (см. README.md пакетов)
- Не смешивай логику разных слоёв в одном файле

### 7. Консистентность npm скриптов

- Полную проверку запускай из корня: `npm run validate:quiet`. Оба режима
  [validate.sh](scripts/validate.sh) запускают `test:coverage`, проверки границ,
  матриц и архивов. Локальный `validate` пакета их полностью не покрывает.
- Обязательную задачу добавляй в `package.json` нужных пакетов, [turbo.json](turbo.json),
  оба режима `validate.sh` и [workspace-checks.ts](scripts/workspace-checks.ts):
  Turbo молча пропускает необъявленные команды.
- Новому серверу с первого инструмента нужны `coverage:check`, генератор и
  `tests/COVERAGE_MATRIX.md`. Правила и исключение Wiki — [§8.4](MCP_SERVER_CHECKLIST.md#84-матрица-инструментов).
- Сохраняй команды разработки по образцу соседнего пакета: `clean`, `lint:fix`,
  `format`, `format:check`, `test`, `test:quiet`, `test:verbose`, `test:watch`, `validate`, `validate:quiet`.

### 8. Защищённые директории (НЕ ТРОГАТЬ!)

- **`yandex_tracker_client/`** — Git submodule, референсная имплементация API Яндекс.Трекера
  - ❌ **НЕЛЬЗЯ** удалять, модифицировать, перемещать
  - ❌ **НЕЛЬЗЯ** добавлять файлы внутрь
  - ✅ **МОЖНО** только читать для справки при разработке API
  - Если submodule не инициализирован: `git submodule update --init`

## 📋 Процесс работы с большими задачами

**Критерии "большой задачи":**
- Требует >3 отдельных этапов выполнения
- Или ожидаемое время >3 часов

**Обязательное планирование:**

1. **Согласуй общий план** с пользователем (краткий список этапов)
2. Если задача связана с API Яндекс Трекера, всегда проверяй валидность плана по официальному клиенту в папке yandex_tracker_client
3. **Создай детальный план** в папке `.agentic-planning/plan_{краткое_описание_большой задачи}/`
    - Структура файлов в этой папке: `1.1_{stage_title}{execution_type}.md`, где execution_type - либо sequential (надо
      выполнить последовательно) или parallel (можно выполнять несколькими разными ИИ агентами в разных ветках
      параллельно)
   - Формат: Markdown с чек-листами и подробным описанием шагов
   - Старайся планировать шаги так, чтобы их могли параллельно исполнять несколько разных ИИ агентов в разных ветках
   - Группируй действия, которые мешают такой параллельности в начале плана (sequential)
   - В плане не должно быть примеров кода. Только инструкции по архитектуре.
4. **Согласуй детальный план** с пользователем, внеси правки
5. **После каждого этапа ОБЯЗАТЕЛЬНО:**
   1. Провалидировать из корня: `npm run validate:quiet`, исправить ошибки
   2. Отметить прогресс в файлах плана
   3. Если финальная валидация показывает, что весь план успешно выполнен, после завершения последнего шага план надо удалить.
   4. Коммит с описанием этапа на русском языке (если ветка `main` или `master` - спроси разрешение)
   5. Пуш в репозиторий
   6. Предложить пользователю продолжить в новой сессии для экономии токенов, дать короткий промпт с указанием названия плана и шага плана для этого. Коротко описать, какие шаги можно дальше выполнять параллельно или только последовательно.

## 🚀 Turborepo

Проект использует **Turborepo** — автоматический порядок задач, кэширование, параллелизация.

**Конфигурация:** `turbo.json`, кэш в `.turbo/`

**Полезные команды:**
- `turbo run build --filter=@fractalizer/mcp-server-yandex-tracker` — только пакет и зависимости
- `turbo run build --graph` — показать граф
- `turbo run build --force` — без кэша

## 🛠️ Команды (Workspace)

Из корня `npm run <task>` раскладывается по workspace'ам через Turborepo — порядок
сборки гарантирован. Полный набор задач — правило №7 выше и `package.json`.

- Один пакет: `turbo run <task> --filter=@fractalizer/mcp-core` либо `npm run <task>`
  из каталога пакета
- **ИИ-агентам:** `validate:quiet` / `test:quiet` / `lint:quiet` — только ошибки, экономия токенов

## 🔧 Dev-интерфейс вызова инструментов (`mcp-dev`)

Доработал инструмент сервера — вызови его как настоящий MCP-клиент, без переподключения MCP к
себе как к агенту и без перезапуска сессии. Команды запускаются из каталога пакета сервера:

```bash
npm run tools:list
npm run tools:call -- fr_yandex_tracker_get_issues '{"issueIds":["TEST-1"],"fields":["key","summary"]}'
npm run tools:batch -- calls.jsonl
```

Имена инструментов всегда с префиксом сервера (`fr_yandex_tracker_`, `yw_` —
`MCP_TOOL_PREFIX` в `src/constants.ts` сервера); список актуальных имён — `npm run tools:list`.

После доработки — обязательно прогони `tools:batch` по кейсам из того, что менял: сами
затронутые инструменты, их граничные значения аргументов и хотя бы один заведомо ошибочный вход.

Запись (`write`/`local-side-effect`) по умолчанию заблокирована; `--dangerously-allow-write`
ставь осознанно и только на время конкретного прогона. Устаревший относительно `src/**` бандл —
это отказ с подсказкой `npm run build`, а не молчаливый неверный результат.

**Вызовы идут в боевой сервис под реальным токеном.** Два агента в разных worktree с этим флагом
бьют по одному и тому же боевому сервису — координируйся с пользователем. Подробности:
[packages/framework/dev-client/README.md](packages/framework/dev-client/README.md).

## 📊 Инструменты качества кода

- `npm run quality` — Knip, CPD и depcruise. Межпакетные дубли проверяй через `npm run cpd:root`.
- Бюджеты ESLint `--max-warnings` в манифестах пакетов только снижай.
  Пороги [Vitest](vitest.shared.ts) не ослабляй.

## Выпуск

Единственный издатель — [GitHub Actions](.github/workflows/release.yml).
Для публичного сервера подготовь wrapper и MCPB. Зарегистрируй оба npm-пакета
в Release Please и настрой npm Trusted Publisher по [§12](MCP_SERVER_CHECKLIST.md#12-выпуск).
Не публикуй вручную. При сбое повторяй только упавшие jobs исходного запуска.

## 📋 Автоматический коммит

**Коммить автоматически ТОЛЬКО если:**
1. ✅ Задача завершена (все TODO выполнены)
2. ✅ Корневая `npm run validate:quiet` успешна (если применимо)
3. ✅ Трогал инструменты сервера — прогнан `npm run tools:batch` по затронутым кейсам (см. выше)
4. ✅ Нет вопросов к пользователю

**Формат:**
```
<тип>: описание

Детали:
- Что/почему/преимущества

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

**Лимиты:** body ≤100 символов на строку, заголовок ≤72 символа
