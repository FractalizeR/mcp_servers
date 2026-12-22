import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import { resolveServerBundle } from '@fractalizer/mcp-cli';
import { defaultBundleResolver } from '#cli/bundle-resolver.js';

vi.mock('@fractalizer/mcp-cli', () => ({ resolveServerBundle: vi.fn() }));

it('передаёт в резолвер модуль сервера Yandex Wiki и пути его бандла', () => {
  defaultBundleResolver();
  const location = vi.mocked(resolveServerBundle).mock.calls[0]?.[0];
  expect(location).toMatchObject({
    packageSpecifier: '@fractalizer/mcp-server-yandex-wiki/dist/yandex-wiki.bundle.cjs',
    relativePath: '../../yandex-wiki.bundle.cjs',
    serverName: 'Yandex Wiki',
  });
  expect(fileURLToPath(location?.moduleUrl ?? '')).toBe(
    fileURLToPath(new URL('../../src/cli/bundle-resolver.ts', import.meta.url))
  );
});
