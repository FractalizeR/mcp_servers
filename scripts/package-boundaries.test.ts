import { throws } from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkBoundaries } from './package-boundaries.js';

test('границы workspace действуют и на новый сервер до его сборки', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'boundaries-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'wrappers'));
  const dev = '@fractalizer/mcp-dev-client';
  const add = (dir: string, name: string, extra: object = {}): string => {
    const path = join(root, dir);
    mkdirSync(join(path, 'src'), { recursive: true });
    writeFileSync(join(path, 'package.json'), JSON.stringify({ name, ...extra }));
    const entry = join(path, 'src/index.ts');
    writeFileSync(entry, '');
    return entry;
  };
  add('framework/dev-client', dev);
  add('framework/infrastructure', '@test/base', {
    exports: { './http': './dist/http.js', './*': './dist/*' },
  });
  add('servers/first', '@test/first');
  const cli = add('framework/cli', '@test/cli');
  const third = add('servers/third', '@test/third', {
    devDependencies: { [dev]: '*' },
    dependencies: { infra: 'npm:@test/base@^1' },
  });
  writeFileSync(cli, `import '@test/base'; export * from '@test/base/http';`);
  writeFileSync(third, `import './internal.js'; // import '${dev}'`);
  checkBoundaries(root);
  for (const [text, reason] of [
    [`export * from '@test/first';`, /запрещена зависимость/],
    [`import type {X} from '${dev}';`, /запрещена зависимость/],
    [`import('${dev}');`, /запрещена зависимость/],
    [`require('@test/base/internal');`, /внутренний путь/],
    [`import 'infra/http/client/index.js';`, /внутренний путь/],
    [`export * as X from '@test/base/internal';`, /внутренний путь/],
    [`import '../../first/src/index.js';`, /выход за границы/],
  ] as const) {
    writeFileSync(third, text);
    throws(() => checkBoundaries(root), reason);
  }
  writeFileSync(third, '');
  writeFileSync(cli, `import '@test/first';`);
  throws(() => checkBoundaries(root), /запрещена зависимость/);
  writeFileSync(cli, '');
  add('framework/core', '@test/core', { dependencies: { '@test/cli': '*' } });
  throws(() => checkBoundaries(root), /package.json: запрещена зависимость/);
  add('framework/core', '@test/core');
  add('servers/third', '@test/third', { dependencies: { [dev]: '*' } });
  throws(() => checkBoundaries(root), /package.json: запрещена зависимость/);
});
