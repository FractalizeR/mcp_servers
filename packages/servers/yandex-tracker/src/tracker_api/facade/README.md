# YandexTrackerFacade — Service-Based Architecture

**Паттерн**: Facade Pattern + Dependency Injection
**Ответственность**: Единая точка входа для всех операций с API Яндекс.Трекера

---

## 🎯 Архитектура

```
YandexTrackerFacade → доменные сервисы → API Operations
                    → операции очередей
```

### Принципы

- Фасад делегирует вызовы сервисам и операциям очередей без бизнес-логики.
- **Type-Safe DI**: Все зависимости через InversifyJS с декораторами `@inject`
- **NO Manual Initialization**: Всё извлекается из DI контейнера

---

## 📦 Зависимости фасада

### 1. UserService
- **Методы**: `ping()`
- **Домен**: Управление пользователями и проверка подключения

### 2. IssueService
- **Методы**: `getIssues()`, `findIssues()`, `createIssue()`, `updateIssue()`, `getIssueChangelog()`, `getIssueTransitions()`, `transitionIssue()`
- **Домен**: CRUD операции для задач

### 3. IssueLinkService
- **Методы**: `getIssueLinks()`, `createLink()`, `deleteLink()`
- **Домен**: Связи между задачами

### 4. IssueAttachmentService
- **Методы**: `getAttachments()`, `uploadAttachment()`, `downloadAttachment()`, `deleteAttachment()`, `getThumbnail()`
- **Домен**: Работа с файлами задач

### 5. Операции очередей
- **Методы**: `getQueues()`, `getQueue()`, `createQueue()`, `updateQueue()`, `getQueueFields()`, `manageQueueAccess()`
- `QueueServicesContainer.queue` содержит `QueueOperationsContainer`. Фасад вызывает
  `execute` соответствующей операции напрямую. Компоненты остаются в `QueueServicesContainer.component`.

### 6. ComponentService
- **Методы**: `getComponents()`, `createComponent()`, `updateComponent()`
- **Домен**: Компоненты очередей

### 7. FieldService
- **Методы**: `getFields()`, `getField()`, `createField()`, `updateField()`
- **Домен**: Кастомные поля

### 8. CommentService
- **Методы**: `addComment()`, `getComments()`, `editComment()`, `deleteComment()`
- **Домен**: Комментарии к задачам

### 9. ChecklistService
- **Методы**: `getChecklist()`, `addChecklistItem()`, `updateChecklistItem()`, `deleteChecklistItem()`
- **Домен**: Чеклисты задач

### 10. WorklogService
- **Методы**: `getWorklogs()`, `addWorklog()`, `updateWorklog()`, `deleteWorklog()`
- **Домен**: Учет времени по задачам

### 11. BulkChangeService
- **Методы**: `bulkUpdateIssues()`, `bulkTransitionIssues()`, `bulkMoveIssues()`, `getBulkChangeStatus()`
- **Домен**: Массовые операции над задачами

### 12. BoardService
- **Методы**: `getBoards()`, `getBoard()`, `createBoard()`, `updateBoard()`, `deleteBoard()`
- **Домен**: Доски (Scrum/Kanban)

### 13. SprintService
- **Методы**: `getSprints()`, `getSprint()`, `createSprint()`, `updateSprint()`
- **Домен**: Спринты

---

## 🔧 Использование

### Через DI контейнер (Production)

```typescript
import { createContainer, loadConfig, TYPES, type YandexTrackerFacade } from '@fractalizer/mcp-server-yandex-tracker';

const container = await createContainer(loadConfig());
const facade = container.get<YandexTrackerFacade>(TYPES.YandexTrackerFacade);
```

### Ручная инъекция (Testing)

В [тестах очередей](../../../tests/tracker_api/facade/yandex-tracker.facade.queue.test.ts)
фасад получает реальные операции с `MockHttpClient`. Так проверяются путь, тело запроса,
пагинация и передача ошибок без обращения к API.

---

## 📊 Метрики

| Метрика | До рефакторинга | После рефакторинга |
|---------|-----------------|---------------------|
| Facade LOC | 1080+ | ~870 (с JSDoc), ~410 (код) |
| Max LOC/сервис | N/A | <200 |
| Сервисов | 0 | 14 |
| Методов | 61 | 61 (без изменений) |
| Cyclomatic Complexity | Высокая | Низкая (только делегирование) |

---

## 🧪 Тестирование

### Unit тесты

Тесты находятся в `tests/tracker_api/facade/`.

**Стратегия**:
- Мокаем сервисы через `vi.fn()`
- Проверяем делегирование вызовов (facade → service)
- Проверяем передачу параметров и возврат результатов

**Пример теста**:

```typescript
it('должна делегировать вызов IssueService.findIssues', async () => {
  const params: FindIssuesInputDto = { query: 'status: open', perPage: 50 };
  const mockResult: FindIssuesResult = { items: [/* ... */], pagination: {/* ... */} };

  vi.mocked(mockIssueService.findIssues).mockResolvedValue(mockResult);

  const result = await facade.findIssues(params);

  expect(mockIssueService.findIssues).toHaveBeenCalledWith(params);
  expect(result).toEqual(mockResult);
});
```

**Запуск тестов**:

```bash
# Все тесты facade
npm test -- tests/tracker_api/facade/

# Только facade тесты (37 тестов)
npm test -- tests/tracker_api/facade/yandex-tracker.facade.test.ts
```

---

## ✅ DoD (Definition of Done)

- [x] Facade <150 строк кода (без JSDoc)
- [x] 14 сервисов созданы (<200 строк каждый)
- [x] Все 61 метод сохранили сигнатуры
- [x] Все JSDoc сохранены
- [x] Нет циклических зависимостей
- [x] Все тесты проходят (37 passed)
- [x] DI регистрация настроена (toSelf())

---

## 🔗 Ссылки

- **Services**: [./services/](./services/)
- **Facade код**: [./yandex-tracker.facade.ts](./yandex-tracker.facade.ts)
- **DI регистрация**: [../../composition-root/definitions/facade-services.ts](../../composition-root/definitions/facade-services.ts)
- **Тесты**: [../../../tests/tracker_api/facade/yandex-tracker.facade.test.ts](../../../tests/tracker_api/facade/yandex-tracker.facade.test.ts)

---

**Дата последнего обновления**: 2025-11-22
**Статус**: ✅ Рефакторинг завершен (Фазы 0-5 ✅)
