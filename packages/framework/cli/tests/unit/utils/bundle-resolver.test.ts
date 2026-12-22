import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { resolveServerBundle } from '#cli/utils/bundle-resolver.js';

const location = {
  moduleUrl: new URL('./cli/bin/mcp-connect.js', import.meta.url).href,
  packageSpecifier: './missing.cjs',
  relativePath: '../../bundle-resolver.test.ts',
  serverName: 'Example',
};

it('предпочитает результат resolve относительно вызывающего модуля', () => {
  expect(
    resolveServerBundle({
      ...location,
      packageSpecifier: '../../bundle-resolver.test.ts',
      relativePath: './missing.cjs',
    })
  ).toBe(fileURLToPath(import.meta.url));
});

it('ищет fallback относительно CLI сервера при ошибке resolve', () => {
  expect(resolveServerBundle(location)).toBe(fileURLToPath(import.meta.url));
});

it('включает обе попытки и имя сервера в ошибку', () => {
  expect(() => resolveServerBundle({ ...location, relativePath: '../../missing.cjs' })).toThrow(
    /Не удалось найти бандл MCP сервера Example\.\n  Primary \(npm resolve \.\/missing\.cjs\): .*missing\.cjs.*[\s\S]*Fallback \(relative\): .*missing\.cjs — файл не существует/
  );
});

it('отличает успешный resolve без файла от ошибки resolve', () => {
  // Встроенный модуль разрешается в собственное имя без файла на диске.
  expect(() =>
    resolveServerBundle({ ...location, packageSpecifier: 'node:fs', relativePath: './missing.cjs' })
  ).toThrow('файл не найден по пути node:fs');
});
