import type { Options } from 'tsup';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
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

/**
 * Базовый конфиг для всех MCP серверов
 *
 * Обеспечивает:
 * - Именованные бандлы для каждого сервера
 * - Единые настройки bundling
 * - Правильный shebang для executable файлов
 * - Лицензии встроенных зависимостей MCP SDK
 * - Bundled framework пакеты
 */
export function defineServerConfig(
  serverName: string,
  additionalOptions: Partial<Options> = {}
): Options {
  return {
    // Используем объектную нотацию для entry, чтобы задать имя выходного файла
    entry: { [`${serverName}.bundle`]: 'src/index.ts' },
    outDir: 'dist',
    format: ['cjs'], // CommonJS для полной совместимости с dynamic require
    platform: 'node',
    target: 'node26',
    sourcemap: true,
    clean: true,
    dts: false, // серверы не экспортируют типы
    bundle: true,
    splitting: false, // Отключаем code splitting для единого бандла
    outExtension: () => ({ js: '.cjs' }), // .cjs расширение для CommonJS
    shims: true, // Для корректной работы __dirname и __filename
    footer: { js: bundledLicenses() },
    external: [
      // Node.js встроенные модули (всегда external)
      'node:*',
    ],
    noExternal: [
      // Явно бандлим все зависимости, кроме встроенных модулей Node.js.
      /.*/,
    ],
    ...additionalOptions,
  };
}
