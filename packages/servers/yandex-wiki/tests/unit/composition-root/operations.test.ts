import { expect, it } from 'vitest';
import { createContainer, TYPES } from '../../../src/index.js';
import { OPERATION_CLASSES, TOOL_CLASSES } from '#composition-root/definitions/index.js';
import { validateDIRegistrations } from '#composition-root/validation.js';
import type { ServerConfig } from '#config';

const config: ServerConfig = {
  token: 'test-token',
  orgId: 'test-org',
  apiBase: 'https://example.invalid',
  requestTimeout: 30000,
  maxBatchSize: 50,
  maxConcurrentRequests: 10,
  logLevel: 'error',
  prettyLogs: false,
  logsDir: '',
  logMaxSize: 10485760,
  logMaxFiles: 5,
  retryAttempts: 3,
  retryMinDelay: 1000,
  retryMaxDelay: 10000,
};

it('разрешает каждую операцию по обоим ключам в любом порядке отдельно для каждого контейнера', async () => {
  const first = await createContainer(config);
  const second = await createContainer(config);
  for (const Operation of OPERATION_CLASSES) {
    const key = Symbol.for(Operation.name);
    const bySymbol = first.get(key);
    const byClass = second.get<object>(Operation);
    expect(bySymbol).toBeInstanceOf(Operation);
    expect(byClass).toBeInstanceOf(Operation);
    expect(first.get<object>(Operation) === bySymbol, Operation.name).toBe(true);
    expect(second.get(key) === byClass, Operation.name).toBe(true);
    expect(byClass).not.toBe(bySymbol);
  }
});

it('публичные TYPES разрешают те же экземпляры операций и инструментов', async () => {
  const container = await createContainer(config);
  const tokens: Readonly<Record<string, symbol>> = TYPES;
  for (const { name } of [...OPERATION_CLASSES, ...TOOL_CLASSES]) {
    const token = tokens[name];
    if (!token) throw new Error(`Нет публичного токена ${name}`);
    expect(container.get(token) === container.get(Symbol.for(name)), name).toBe(true);
  }
});

it('отклоняет одинаковый ключ инструмента и операции', () => {
  const operation = OPERATION_CLASSES[0];
  const original = operation.name;
  const name = TOOL_CLASSES[0].name;
  try {
    Object.defineProperty(operation, 'name', { value: name });
    expect(validateDIRegistrations).toThrow(name);
  } finally {
    Object.defineProperty(operation, 'name', { value: original });
  }
});
