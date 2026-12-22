import { match, strictEqual } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { test } from 'node:test';

test('повторная проверка формата не пропускает синтаксическую ошибку', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'format-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = join(cwd, 'example.ts');
  const check = () =>
    spawnSync('bash', [resolve('scripts/check-format.sh'), 'example.ts'], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${resolve('node_modules/.bin')}${delimiter}${process.env['PATH']}`,
      },
    });

  writeFileSync(file, 'const value = 1;\n');
  strictEqual(check().status, 0);
  writeFileSync(file, 'const value = ;\n');
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = check();
    strictEqual(result.status, 2, result.stderr);
    match(result.stderr, /example\.ts: SyntaxError/);
  }
});
