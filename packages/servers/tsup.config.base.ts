import type { Options } from 'tsup';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// noExternal имеет приоритет над external: SDK и его зависимости попадают
// внутрь автономного .cjs, который распространяется и без node_modules.
function bundledLicenses(): string {
  return ['@modelcontextprotocol/server', '@modelcontextprotocol/core', '@opentelemetry/api']
    .map((name) => {
      const path = join(process.cwd(), '../../..', 'node_modules', name, 'LICENSE');
      return `/*! ${name}\n${readFileSync(path, 'utf8').replaceAll('*/', '* /')}\n*/`;
    })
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
    target: 'node22',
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
