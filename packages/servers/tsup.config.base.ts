import type { Options } from 'tsup';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chmod, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// У агентов MIT-текст находится в README. При его изменении перепроверяем
// границы извлечения и уведомление целиком, включая сведения об авторе.
function axiosLicenses(): string[] {
  const axios = createRequire(join(process.cwd(), 'package.json')).resolve('axios/package.json');
  const proxy = createRequire(axios).resolve('https-proxy-agent/package.json');
  const agent = createRequire(proxy).resolve('agent-base/package.json');
  const axiosHash = '24e28813d0f2d61c88e8c5fa303e4772ff139a37a9b9a25aaf64818aa441cec8';
  const agentHash = '35947eebac36a6f0373c66e935d7e2d45c1bbc0007474d9e754502e78f7a7fa4';
  const notices = [
    ['axios', axios, axiosHash],
    ['https-proxy-agent', proxy, agentHash],
    ['agent-base', agent, agentHash],
  ] as const;
  return notices.map(([name, manifest, expected]) => {
    const file = join(dirname(manifest), name === 'axios' ? 'LICENSE' : 'README.md');
    const raw = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    const text = (
      name === 'axios' ? raw : raw.split('(The MIT License)')[1]?.split('\n\n[')[0]
    )?.trim();
    if (
      !text ||
      createHash('sha256').update(text.replace(/\s+/g, ' ')).digest('hex') !== expected
    ) {
      throw new Error(`Проверь текст лицензии ${name} в ${file}`);
    }
    return `/*! ${name}\n${text.replaceAll('&lt;', '<').replaceAll('&gt;', '>')}\n*/`;
  });
}

// noExternal имеет приоритет над external: SDK и его зависимости попадают
// внутрь автономного .cjs, который распространяется и без node_modules.
function bundledLicenses(): string {
  return ['@modelcontextprotocol/server', '@modelcontextprotocol/core', '@opentelemetry/api']
    .map((name) => {
      const path = join(process.cwd(), '../../..', 'node_modules', name, 'LICENSE');
      return `/*! ${name}\n${readFileSync(path, 'utf8').replaceAll('*/', '* /')}\n*/`;
    })
    .concat(axiosLicenses())
    .join('\n');
}

// Node и TypeScript разрешают #импорты относительно ближайшего package.json.
async function writeDistManifest(): Promise<void> {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
    imports: Record<string, string>;
  };
  const imports = Object.fromEntries(
    Object.entries(pkg.imports)
      .filter(([, target]) => target.startsWith('./src/'))
      .map(([key, target]) => [key, target.replace(/^\.\/src\//, './').replace(/\.ts$/, '.js')])
  );
  await writeFile('dist/package.json', JSON.stringify({ type: 'module', imports }, null, 2) + '\n');
}

export function defineServerConfig(serverName: string): Options[] {
  const common: Options = {
    platform: 'node',
    target: 'node26',
    sourcemap: true,
    // dist очищен перед tsc. Оба бандла собираются параллельно поверх его вывода.
    clean: false,
    dts: false,
    bundle: true,
    splitting: false,
    shims: true,
  };
  return [
    {
      ...common,
      entry: { [`${serverName}.bundle`]: 'src/server.ts' },
      outDir: 'dist',
      format: ['cjs'],
      outExtension: () => ({ js: '.cjs' }),
      footer: { js: bundledLicenses() },
      external: ['node:*'],
      noExternal: [/.*/],
      onSuccess: writeDistManifest,
    },
    {
      ...common,
      entry: ['src/cli/bin/mcp-connect.ts'],
      outDir: 'dist/cli/bin',
      format: ['esm'],
      external: ['@fractalizer/mcp-cli', 'commander'],
      // При перезаписи JS от tsc esbuild сохраняет его режим без права на запуск.
      onSuccess: () => chmod('dist/cli/bin/mcp-connect.js', 0o755),
    },
  ];
}
