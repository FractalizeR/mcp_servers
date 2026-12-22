import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import { resolveServerBundle } from '@fractalizer/mcp-cli';
import { defaultBundleResolver } from '#cli/bundle-resolver.js';

vi.mock('@fractalizer/mcp-cli', () => ({ resolveServerBundle: vi.fn() }));

it('передаёт в резолвер модуль сервера Yandex Tracker и пути его бандла', () => {
  defaultBundleResolver();
  const location = vi.mocked(resolveServerBundle).mock.calls[0]?.[0];
  expect(location).toMatchObject({
    packageSpecifier: '@fractalizer/mcp-server-yandex-tracker/dist/yandex-tracker.bundle.cjs',
    relativePath: '../../yandex-tracker.bundle.cjs',
    serverName: 'Yandex Tracker',
  });
  expect(fileURLToPath(location?.moduleUrl ?? '')).toBe(
    fileURLToPath(new URL('../../src/cli/bundle-resolver.ts', import.meta.url))
  );
});
