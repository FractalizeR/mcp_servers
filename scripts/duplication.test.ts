import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

test('CPD: порог действует внутри пакета и между серверами', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'cpd-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dirs = ['first', 'second'].map((name) => join(root, name, 'src'));
  for (const dir of dirs) mkdirSync(dir, { recursive: true });
  const [first, second] = dirs;
  assert.ok(first && second);
  const sample = Array.from({ length: 60 }, (_, i) => `export const key${i} = ${i};`).join('\n');
  writeFileSync(join(first, 'a.ts'), sample);
  writeFileSync(join(second, 'b.ts'), sample);
  const run = (cwd: string, args: string[], expected: number): void => {
    const result = spawnSync(resolve('node_modules/.bin/jscpd'), args, { cwd, encoding: 'utf8' });
    const output = result.stdout + result.stderr;
    assert.equal(result.status, expected, output);
    if (expected) assert.match(output, /over threshold \(5%\)/);
  };
  const config = resolve('.jscpd.json');
  const args = ['--config', config, '--silent'];
  run(root, [first, ...args], 0);
  run(root, [...dirs, ...args], 1);
  writeFileSync(join(first, 'b.ts'), sample);
  const { scripts } = JSON.parse(readFileSync('packages/framework/cli/package.json', 'utf8')) as {
    scripts: Record<string, string>;
  };
  for (const mode of ['cpd', 'cpd:quiet']) {
    const command = scripts[mode];
    assert.ok(command && command.startsWith('jscpd '));
    run(join(root, 'first'), command.split(' ').slice(1), 1);
  }
});
