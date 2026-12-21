import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import type { FakeApiRequest } from './fake-api-server.js';
import type { JsonRpcResponse } from './wire-session.js';

interface ExpectedCollection {
  path: string;
  query: string;
  body: Record<string, unknown>;
  items: readonly object[];
}

function checkRequests(requests: readonly FakeApiRequest[], expected: ExpectedCollection): void {
  strictEqual(requests.length, 2, 'После 503 ожидается ровно один повтор');
  for (const [index, request] of requests.entries()) {
    const label = `Попытка ${index + 1}`;
    strictEqual(request.method, 'POST', `${label}: метод`);
    strictEqual(request.path, expected.path, `${label}: путь`);
    strictEqual(request.query, expected.query, `${label}: параметры URL`);
    deepStrictEqual(JSON.parse(request.bodyRaw), expected.body, `${label}: тело POST`);
  }
}

function checkResponse(call: JsonRpcResponse, items: readonly object[]): void {
  strictEqual(call.jsonrpc, '2.0');
  strictEqual(call.error, undefined, 'tools/call вернул ошибку JSON-RPC');
  const result = call.result;
  ok(result && (result.isError === undefined || result.isError === false), 'Ошибка tools/call');
  ok(Array.isArray(result.content), 'Ожидался content');
  const block = result.content[0];
  ok(block?.type === 'text' && typeof block.text === 'string', 'Ожидался текстовый блок');
  const payload = JSON.parse(block.text) as {
    success?: boolean;
    data?: { mode?: string; itemsOnPage?: number; items?: unknown };
  };
  deepStrictEqual(result.structuredContent, payload, 'Текст и structuredContent расходятся');
  strictEqual(payload.success, true);
  ok(payload.data, 'В ответе отсутствует data');
  strictEqual(payload.data.mode, 'full');
  strictEqual(payload.data.itemsOnPage, items.length);
  deepStrictEqual(payload.data.items, items, 'Потеряны данные после повтора');
}

export function assertRetriedCollection(
  requests: readonly FakeApiRequest[],
  call: JsonRpcResponse,
  expected: ExpectedCollection
): void {
  ok(expected.items.length > 0, 'Для проверки повтора нужны непустые данные');
  checkRequests(requests, expected);
  checkResponse(call, expected.items);
}
