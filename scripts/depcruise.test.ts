import { deepStrictEqual, ok, strictEqual } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

test('dependency-cruiser различает workspace, локальные файлы и соседний сервер', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'graph-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'tsconfig.json'), '{}');
  mkdirSync(join(cwd, 'node_modules'));
  for (const path of [
    'framework/cli',
    'framework/infrastructure',
    'framework/dev-client',
    'servers/first',
    'servers/third',
  ]) {
    const dir = join(cwd, 'packages', path);
    mkdirSync(join(dir, 'src'), { recursive: true });
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist/index.js'), 'export const x=1;');
    writeFileSync(join(dir, 'src/local.ts'), 'export const x=1;');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ main: 'dist/index.js' }));
    symlinkSync(dir, join(cwd, 'node_modules', basename(path)), 'junction');
  }
  writeFileSync(
    join(cwd, 'packages/framework/cli/src/index.ts'),
    `import 'first'; import 'infrastructure';`
  );
  writeFileSync(
    join(cwd, 'packages/servers/third/src/index.ts'),
    `import 'dev-client'; export * from 'first'; import '../../first/src/local.js'; import './local.js';`
  );
  const manifest = findPackageJSON('dependency-cruiser', import.meta.url);
  ok(manifest);
  const { bin } = JSON.parse(readFileSync(manifest, 'utf8')) as { bin: { depcruise: string } };
  const result = spawnSync(
    process.execPath,
    [
      resolve(dirname(manifest), bin.depcruise),
      'packages',
      '-c',
      resolve('.dependency-cruiser.cjs'),
      '-T',
      'json',
    ],
    { cwd, encoding: 'utf8' }
  );
  ok(result.stdout, result.error?.message ?? result.stderr);
  const graph = JSON.parse(result.stdout) as {
    modules: { dependencies: { couldNotResolve: boolean }[] }[];
    summary: { violations: { rule: { name: string } }[] };
  };
  const edges = graph.modules.flatMap((m) => m.dependencies);
  strictEqual(edges.length, 6);
  strictEqual(
    edges.some((edge) => edge.couldNotResolve),
    false
  );
  deepStrictEqual(graph.summary.violations.map((v) => v.rule.name).sort(), [
    'independent-servers',
    'independent-servers',
    'no-reverse-dependencies',
    'no-runtime-dev-client',
  ]);
});
