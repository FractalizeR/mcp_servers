import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryCacheManager } from '@fractalizer/mcp-infrastructure';
import { MockHttpClient } from '@fractalizer/mcp-infrastructure/http/client/mock-http-client.js';
import { createMockLogger, createPartialMock } from '#helpers/mock-factories.js';
import { createQueueFixture } from '#helpers/queue.fixture.js';
import { createQueueFieldFixture } from '#helpers/queue-field.fixture.js';
import { createQueuePermissionsFixture } from '#helpers/queue-permission.fixture.js';
import {
  CreateQueueOperation,
  GetQueueFieldsOperation,
  GetQueueOperation,
  GetQueuesOperation,
  ManageQueueAccessOperation,
  UpdateQueueOperation,
} from '#tracker_api/api_operations/queue/index.js';
import type { CreateQueueDto } from '#tracker_api/dto/index.js';
import {
  QueueOperationsContainer,
  QueueServicesContainer,
} from '#tracker_api/facade/services/containers/index.js';
import { YandexTrackerFacade } from '#tracker_api/facade/yandex-tracker.facade.js';

describe('YandexTrackerFacade: очереди', () => {
  let http: MockHttpClient;
  let facade: YandexTrackerFacade;

  beforeEach(() => {
    http = new MockHttpClient();
    const deps = [http, new InMemoryCacheManager(300000), createMockLogger()] as const;
    const operations = new QueueOperationsContainer(
      new GetQueuesOperation(...deps),
      new GetQueueOperation(...deps),
      new CreateQueueOperation(...deps),
      new UpdateQueueOperation(...deps),
      new GetQueueFieldsOperation(...deps),
      new ManageQueueAccessOperation(...deps)
    );
    facade = new YandexTrackerFacade(
      createPartialMock({}),
      createPartialMock({}),
      new QueueServicesContainer(operations, createPartialMock({})),
      createPartialMock({}),
      createPartialMock({})
    );
  });

  it('getQueues без параметров запрашивает первую страницу', async () => {
    const items = [createQueueFixture()];
    http.setResponse('GET', '/v3/queues?perPage=50', items);
    expect(await facade.getQueues()).toMatchObject({ items, pagination: { hasNextPage: false } });
  });

  it('getQueues передаёт expand и продолжает обход по курсору ответа', async () => {
    const next = '/v3/queues?perPage=1&expand=projects&page=2';
    http.setResponse('GET', '/v3/queues?perPage=1&expand=projects', [createQueueFixture()], {
      link: `<https://api.tracker.yandex.net${next}>; rel="next"`,
    });
    const second = [createQueueFixture({ key: 'NEXT' })];
    http.setResponse('GET', next, second);
    const { pagination } = await facade.getQueues({ perPage: 1, expand: 'projects' });
    expect(pagination.hasNextPage).toBe(true);
    expect(await facade.getQueues({ cursor: pagination.nextCursor })).toMatchObject({
      items: second,
      pagination: { hasNextPage: false },
    });
  });

  it('getQueues сохраняет пустую страницу', async () => {
    http.setResponse('GET', '/v3/queues?perPage=50', []);
    expect((await facade.getQueues()).items).toEqual([]);
  });

  it('getQueue получает очередь по ключу', async () => {
    const queue = createQueueFixture();
    http.setResponse('GET', '/v3/queues/TEST', queue);
    expect(await facade.getQueue({ queueId: 'TEST' })).toEqual(queue);
  });

  it('getQueue передаёт expand', async () => {
    const queue = createQueueFixture();
    http.setResponse('GET', '/v3/queues/TEST?expand=projects', queue);
    expect(await facade.getQueue({ queueId: 'TEST', expand: 'projects' })).toEqual(queue);
  });

  it('getQueue пробрасывает ошибку HTTP-клиента', async () => {
    const error = new Error('Queue not found');
    vi.spyOn(http, 'get').mockRejectedValueOnce(error);
    await expect(facade.getQueue({ queueId: 'INVALID' })).rejects.toBe(error);
  });

  it('createQueue передаёт DTO целиком', async () => {
    const data: CreateQueueDto = {
      key: 'NEW',
      name: 'New Queue',
      lead: 'lead-user',
      defaultType: 'task',
      defaultPriority: 'normal',
      issueTypesConfig: [
        { issueType: 'task', workflow: 'quickStartV2PresetWorkflow', resolutions: ['fixed'] },
      ],
    };
    const queue = createQueueFixture({ key: data.key, name: data.name });
    http.setResponse('POST', '/v3/queues/', queue);
    expect(await facade.createQueue(data)).toEqual(queue);
    expect(http.getRequestHistory()[0]?.data).toEqual(data);
  });

  it('updateQueue передаёт только изменения в теле PATCH', async () => {
    const updates = { name: 'Updated Queue' };
    const queue = createQueueFixture(updates);
    http.setResponse('PATCH', '/v3/queues/TEST', queue);
    expect(await facade.updateQueue({ queueId: 'TEST', updates })).toEqual(queue);
    expect(http.getRequestHistory()[0]?.data).toEqual(updates);
  });

  it('getQueueFields возвращает поля очереди', async () => {
    const fields = [createQueueFieldFixture()];
    http.setResponse('GET', '/v3/queues/TEST/fields', fields);
    expect(await facade.getQueueFields({ queueId: 'TEST' })).toEqual(fields);
  });

  it('getQueueFields сохраняет пустой список', async () => {
    http.setResponse('GET', '/v3/queues/TEST/fields', []);
    expect(await facade.getQueueFields({ queueId: 'TEST' })).toEqual([]);
  });

  it('manageQueueAccess передаёт разрешение, вид субъекта и действие', async () => {
    const permissions = createQueuePermissionsFixture();
    http.setResponse('PATCH', '/v3/queues/TEST/permissions', permissions);
    const subjects = ['user1'];
    const result = await facade.manageQueueAccess({
      queueId: 'TEST',
      accessData: { permission: 'write', subjectKind: 'users', subjects, action: 'add' },
    });
    expect(result).toEqual(permissions);
    expect(http.getRequestHistory()[0]?.data).toEqual({ write: { users: { add: subjects } } });
  });

  it('manageQueueAccess пробрасывает отказ в доступе', async () => {
    const error = new Error('Forbidden');
    vi.spyOn(http, 'patch').mockRejectedValueOnce(error);
    await expect(
      facade.manageQueueAccess({
        queueId: 'TEST',
        accessData: {
          permission: 'write',
          subjectKind: 'users',
          subjects: ['user1'],
          action: 'remove',
        },
      })
    ).rejects.toBe(error);
  });
});
