import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkCommands, checkEntries, checkStandalone } from './packed-consumer.js';

test('запуск требует shebang и автономного бандла', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'packed-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const pkg = join(dir, 'node_modules', 'example');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(
    join(pkg, 'package.json'),
    JSON.stringify({ bin: { 'mcp-server-example': 'cli' } })
  );
  writeFileSync(join(pkg, 'cli'), 'process.exit(0);');
  assert.throws(() => checkCommands(dir, 'example'), /shebang/);
  const bundle = join(dir, 'example.bundle.cjs');
  writeFileSync(bundle, "require('absent-example-dependency');");
  assert.throws(() => checkStandalone(dir, bundle, '1.0.0'), /absent-example-dependency/);
});

test('экспорт в архиве требует и JS, и декларацию', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'packed-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const pkg = join(dir, 'node_modules', 'example');
  mkdirSync(pkg, { recursive: true });
  const entry = { types: './index.d.ts', default: './index.js' };
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ exports: { '.': entry } }));
  assert.throws(() => checkEntries(dir, 'example'), /index\.d\.ts/);
  writeFileSync(join(pkg, 'index.d.ts'), '');
  assert.throws(() => checkEntries(dir, 'example'), /index\.js/);
  writeFileSync(join(pkg, 'index.js'), '');
  assert.deepEqual(checkEntries(dir, 'example'), ['example']);
});
