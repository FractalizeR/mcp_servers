import { match, strictEqual } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { test } from 'node:test';

test('npm run knip находит неиспользуемые экспорты в исходниках обоих серверов', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'knip-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as {
    scripts: Record<string, string>;
  };
  const { knip, 'knip:root': root } = scripts;
  strictEqual(root, 'knip --strict');
  for (const name of ['quality', 'validate:security']) {
    match(scripts[name] ?? '', /^npm run knip:root && /);
  }
  const manifest = {
    private: true,
    workspaces: ['packages/servers/*'],
    scripts: { knip, 'knip:root': root },
  };
  writeFileSync(join(cwd, 'package.json'), JSON.stringify(manifest));
  copyFileSync('knip.json', join(cwd, 'knip.json'));
  for (const server of ['tracker', 'wiki']) {
    const dir = join(cwd, 'packages/servers', `yandex-${server}`);
    mkdirSync(join(dir, 'src'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: server }));
    writeFileSync(join(dir, 'src/index.ts'), "export { used } from './values.js';");
    writeFileSync(join(dir, 'src/values.ts'), `export const used = 1, unused_${server} = 2;`);
  }
  const result = spawnSync('npm', ['run', 'knip'], {
    cwd,
    env: {
      ...process.env,
      PATH: `${resolve('node_modules/.bin')}${delimiter}${process.env['PATH']}`,
    },
    encoding: 'utf8',
  });
  const output = result.stdout + result.stderr;
  strictEqual(result.status, 1, output);
  match(output, /unused_tracker/);
  match(output, /unused_wiki/);
});
