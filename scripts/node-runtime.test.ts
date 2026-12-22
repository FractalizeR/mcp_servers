import { strictEqual } from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';

test('минимальная версия Node согласована у пакетов, lock и MCPB', () => {
  const major = Number(readFileSync('.nvmrc', 'utf8').trim());
  const minimum = `>=${major}.0.0`;
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, { engines?: { node?: string } }>;
  };
  for (const file of ['package.json', ...globSync('packages/*/*/package.json')]) {
    const pkg = JSON.parse(readFileSync(file, 'utf8')) as {
      engines: { node: string };
      scripts?: Record<string, string>;
    };
    const key = file === 'package.json' ? '' : dirname(file).replaceAll('\\', '/');
    strictEqual(pkg.engines.node, minimum, file);
    strictEqual(lock.packages[key]?.engines?.node, minimum, `lock: ${file}`);
    if (!key.startsWith('packages/servers/') || !pkg.scripts?.['build:mcpb']) continue;
    const template = `${key}/manifest.template.json`;
    const manifest = JSON.parse(readFileSync(template, 'utf8')) as {
      compatibility: { runtimes: { node: string } };
    };
    strictEqual(manifest.compatibility.runtimes.node, minimum, template);
  }
});
