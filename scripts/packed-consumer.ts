import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

interface Packed {
  name: string;
  file: string;
  integrity: string;
}

interface Entry {
  version?: string;
  link?: boolean;
  resolved?: string;
  integrity?: string;
  dependencies?: Record<string, string>;
}

// Сохраняем зафиксированные внешние зависимости и их вложение. Workspace-ссылки
// заменяем архивами, чтобы потребитель не мог разрешить импорт через исходники.
function install(dir: string, output: string, packed: Packed[]): void {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, Entry>;
  };
  const entries = lock.packages;
  const dependencies: Record<string, string> = {};
  const types = entries['node_modules/@types/node']?.version;
  if (!types) throw new Error('В lock отсутствует @types/node');
  dependencies['@types/node'] = types;
  for (const [key, link] of Object.entries(entries)) {
    if (!link.link || !link.resolved) continue;
    const pkg = packed.find((item) => key === `node_modules/${item.name}`);
    const source = link.resolved;
    delete entries[key];
    if (pkg) {
      const resolved = pathToFileURL(join(output, pkg.file)).href;
      dependencies[pkg.name] = resolved;
      entries[key] = { ...entries[source], resolved, integrity: pkg.integrity };
    }
    for (const [path, entry] of Object.entries(entries)) {
      if (!path.startsWith(`${source}/node_modules/`)) continue;
      if (pkg) entries[key + path.slice(source.length)] = entry;
      delete entries[path];
    }
    delete entries[source];
  }
  assert.equal(Object.keys(dependencies).length, packed.length + 1, 'Неполный lock workspace');
  entries[''] = { dependencies };
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ type: 'module', private: true, dependencies })
  );
  writeFileSync(join(dir, 'package-lock.json'), JSON.stringify(lock));
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--omit=dev'], {
    cwd: dir,
  });
}

export function checkEntries(dir: string, name: string): string[] {
  const root = join(dir, 'node_modules', name);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    exports?: Record<string, string | Record<string, string>>;
    bin?: Record<string, string>;
  };
  const imports: string[] = [];
  for (const [key, value] of Object.entries(pkg.exports ?? {})) {
    if (key.includes('*')) continue;
    for (const target of typeof value === 'string' ? [value] : Object.values(value)) {
      if (!existsSync(join(root, target))) throw new Error(`${name}: нет ${target}`);
    }
    if (!key.endsWith('.cjs')) imports.push(name + key.slice(1));
  }
  for (const path of Object.values(pkg.bin ?? {})) {
    if (!existsSync(join(root, path))) throw new Error(`${name}: нет ${path}`);
  }
  return imports;
}

function commandOptions(dir: string) {
  return {
    cwd: dir,
    timeout: 15000,
    maxBuffer: 8 * 1024 * 1024,
    env: {
      PATH: dirname(process.execPath),
      HOME: dir,
      LOG_LEVEL: 'error',
      YANDEX_ORG_ID: '123456',
      YANDEX_WIKI_TOKEN: 'OAuth dummy-token-for-smoke-test',
      YANDEX_TRACKER_TOKEN: 'dummy-token-for-smoke-test',
    },
  };
}

export function checkStandalone(dir: string, entry: string, version: string): void {
  const params = {
    protocolVersion: '2025-11-25',
    clientInfo: { name: 'packed-consumer', version: '1' },
    capabilities: {},
  };
  const input = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params }) + '\n';
  const raw = execFileSync(process.execPath, [entry], { ...commandOptions(dir), input });
  const reply = JSON.parse(raw.toString()) as { result: { serverInfo: { version: string } } };
  assert.equal(reply.result.serverInfo.version, version);
}

export function checkCommands(dir: string, name: string): void {
  const root = join(dir, 'node_modules', name);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    bin?: Record<string, string>;
  };
  for (const [command, file] of Object.entries(pkg.bin ?? {})) {
    const options = commandOptions(dir);
    const entry = join(root, file);
    assert.match(
      readFileSync(entry, 'utf8'),
      /^#!\/usr\/bin\/env node\r?\n/,
      `Нет shebang: ${entry}`
    );
    const bin = join(dir, 'node_modules', '.bin', command);
    if (command.endsWith('-connect')) {
      assert.match(execFileSync(bin, ['--help'], options).toString(), /doctor/);
    } else if (command.startsWith('mcp-server-')) {
      const input =
        JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) + '\n';
      // Имя команды общее у wrapper и scoped-пакета, npm ставит только одну ссылку.
      for (const executable of [entry, bin]) {
        const raw = execFileSync(executable, [], { ...options, input });
        const reply = JSON.parse(raw.toString()) as { result: { tools: object[] } };
        assert.ok(reply.result.tools.length, `Пустой каталог ${command}`);
      }
    }
  }
}

export function checkConsumer(output: string, packed: Packed[]): void {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-consumer-'));
  try {
    install(dir, output, packed);
    const imports = packed.flatMap(({ name }) => checkEntries(dir, name));
    const probe = imports.map((name) => `import ${JSON.stringify(name)};`).join('\n');
    writeFileSync(join(dir, 'consumer.mjs'), probe);
    execFileSync(process.execPath, ['consumer.mjs'], { cwd: dir, timeout: 30000 });
    for (const { name } of packed) checkCommands(dir, name);
    writeFileSync(
      join(dir, 'consumer.mts'),
      `${probe}
import { BaseTool } from '@fractalizer/mcp-core/tools';
import type { HttpConfig, LoggerConfig, ParallelExecutorConfig } from '@fractalizer/mcp-infrastructure/config';
import { YandexTrackerFacade } from '@fractalizer/mcp-server-yandex-tracker';
import { YandexWikiFacade, PageService } from '@fractalizer/mcp-server-yandex-wiki';
`
    );
    execFileSync(
      resolve('node_modules/.bin/tsc'),
      [
        '--ignoreConfig',
        '--strict',
        '--module',
        'NodeNext',
        '--target',
        'ES2024',
        '--types',
        'node',
        '--noEmit',
        '--skipLibCheck',
        'false',
        'consumer.mts',
      ],
      { cwd: dir, stdio: 'inherit' }
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
