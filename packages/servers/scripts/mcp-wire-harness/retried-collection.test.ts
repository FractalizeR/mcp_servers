import { throws } from 'node:assert/strict';
import { test } from 'node:test';
import { assertRetriedCollection } from './retried-collection.js';
import type { FakeApiRequest } from './fake-api-server.js';
import type { JsonRpcResponse } from './wire-session.js';

const expected = { path: '/search', query: 'page=1', body: { query: 'test' }, items: [{ id: 1 }] };
const request = {
  method: 'POST',
  path: expected.path,
  query: expected.query,
  bodyRaw: JSON.stringify(expected.body),
};
const envelope = { jsonrpc: '2.0', id: 2 } as const;
const data = { mode: 'full', itemsOnPage: 1, items: expected.items };
const payload = { success: true, data };
const result = {
  content: [{ type: 'text', text: JSON.stringify(payload) }],
  structuredContent: payload,
};

test('обе попытки должны совпадать с ожидаемым запросом', () => {
  const check = (...requests: FakeApiRequest[]): void =>
    assertRetriedCollection(requests, { ...envelope, result }, expected);
  check(request, request);
  throws(() => check(request), /ровно один повтор/);
  throws(() => check(request, request, request), /ровно один повтор/);
  throws(() => check({ ...request, method: 'GET' }, request), /метод/);
  throws(() => check(request, { ...request, path: '/wrong' }), /путь/);
  throws(() => check(request, { ...request, query: 'page=9' }), /параметры URL/);
  throws(() => check(request, { ...request, bodyRaw: '{}' }), /тело POST/);
});

test('ошибка JSON-RPC, ошибка инструмента и потеря данных не считаются успехом', () => {
  const check = (response: JsonRpcResponse): void =>
    assertRetriedCollection([request, request], response, expected);
  const error = { code: -32603, message: 'Internal error' };
  throws(() => check({ ...envelope, error }), /JSON-RPC/);
  throws(() => check({ ...envelope, error, result }), /JSON-RPC/);
  throws(() => check(envelope), /Ошибка tools/);
  throws(() => check({ ...envelope, result: {} }), /content/);
  throws(() => check({ ...envelope, result: { ...result, isError: true } }), /Ошибка tools/);
  const lost = { success: true, data: { ...data, items: [] } };
  const content = [{ type: 'text', text: JSON.stringify(lost) }];
  throws(
    () => check({ ...envelope, result: { content, structuredContent: lost } }),
    /Потеряны данные/
  );
});
