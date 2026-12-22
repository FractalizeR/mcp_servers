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
  const { edges, violations } = checkGraph(cwd);
  strictEqual(edges.length, 6);
  deepStrictEqual(violations, [
    'independent-servers',
    'independent-servers',
    'no-reverse-dependencies',
    'no-runtime-dev-client',
  ]);
});

test('границы API действуют и для нового сервера без регистрации его имени', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'server-layers-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'tsconfig.json'), '{}');
  const layers = ['tracker_api', 'wiki_api', 'local_api', 'api'];
  for (const layer of layers) {
    const root = join(cwd, 'packages/servers', layer, 'src');
    const file = (path: string, ...imports: string[]): void => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), imports.map((target) => `import '${target}.js';`).join('\n'));
    };
    file(`${layer}/api_operations/op.ts`);
    file(`${layer}/facade/index.ts`, '../api_operations/op');
    file(`${layer}/dto/data.ts`);
    file(`${layer}/entities/model.ts`);
    file('composition-root/container.ts', `../${layer}/api_operations/op`);
    file(
      'tools/valid.ts',
      `../${layer}/facade/index`,
      `../${layer}/dto/data`,
      `../${layer}/entities/model`
    );
    file(`${layer}/invalid.ts`, '../tools/valid');
    file('tools/invalid.ts', `../${layer}/api_operations/op`);
    file('common/invalid.ts', `../${layer}/api_operations/op`);
  }
  const { edges, violations } = checkGraph(cwd);
  strictEqual(edges.length, 8 * layers.length);
  deepStrictEqual(
    violations,
    layers
      .flatMap(() => [
        'server-api-no-mcp',
        'server-tools-use-facade-only',
        'server-operations-isolation',
        'server-operations-isolation',
      ])
      .sort()
  );
});

test('Node exports разрешаются через node, import и default без main', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'exports-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'tsconfig.json'), '{}');
  const src = join(cwd, 'packages/servers/third/src');
  const pkg = join(cwd, 'node_modules/example');
  mkdirSync(src, { recursive: true });
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, 'entry.js'), 'export const x = 1;');
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({
      exports: {
        '.': { require: './missing.cjs', node: { import: './entry.js' } },
        './sub': { default: './entry.js' },
      },
    })
  );
  writeFileSync(join(src, 'index.ts'), `import 'example'; import 'example/sub';`);
  const { edges, violations } = checkGraph(cwd);
  strictEqual(edges.length, 2);
  deepStrictEqual(violations, []);
});

for (const [left, right] of [
  ['tools/item/item.tool', 'tools/item/item.definition'],
  ['third_api/facade/services/item.service', 'third_api/facade/services/index'],
] as const) {
  for (const rule of ['no-circular', 'no-unresolved']) {
    test(`${rule} блокирует нарушение в ${left}`, (t) => {
      const cwd = mkdtempSync(join(tmpdir(), 'imports-'));
      t.after(() => rmSync(cwd, { recursive: true, force: true }));
      writeFileSync(join(cwd, 'tsconfig.json'), '{}');
      const src = join(cwd, 'packages/servers/third/src');
      mkdirSync(join(src, dirname(left)), { recursive: true });
      writeFileSync(join(src, `${left}.ts`), `export type { A } from './${basename(right)}.js';`);
      const target = join(src, `${right}.ts`);
      writeFileSync(target, `export type A = string;`);
      deepStrictEqual(checkGraph(cwd).violations, []);
      const invalid =
        rule === 'no-circular'
          ? `export type { A as B } from './${basename(left)}.js';`
          : `import './missing.js';`;
      writeFileSync(target, `export type A = string; ${invalid}`);
      deepStrictEqual(checkGraph(cwd, rule === 'no-unresolved' ? 1 : 0).violations, [rule]);
    });
  }
}

function checkGraph(
  cwd: string,
  unresolved = 0
): { edges: { couldNotResolve: boolean }[]; violations: string[] } {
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
    summary: {
      advisedExitCode: number;
      violations: { rule: { name: string; severity: string } }[];
    };
  };
  const edges = graph.modules.flatMap((m) => m.dependencies);
  strictEqual(edges.filter((edge) => edge.couldNotResolve).length, unresolved);
  for (const { rule } of graph.summary.violations) strictEqual(rule.severity, 'error', rule.name);
  strictEqual(result.status, 0);
  strictEqual(graph.summary.advisedExitCode > 0, graph.summary.violations.length > 0);
  return { edges, violations: graph.summary.violations.map((v) => v.rule.name).sort() };
}
