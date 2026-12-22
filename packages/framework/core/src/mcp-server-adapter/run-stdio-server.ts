import { readFileSync } from 'node:fs';
import { createMcpServerAdapter } from './create-mcp-server-adapter.js';
import type { McpServerAdapterOptions } from './types.js';

interface PreparedServer {
  logger: McpServerAdapterOptions['logger'];
  options(): Omit<McpServerAdapterOptions, 'version' | 'logger'>;
}

function packageVersion(packageUrl: URL): string {
  try {
    const { version } = JSON.parse(readFileSync(packageUrl, 'utf8')) as { version?: string };
    if (typeof version === 'string' && version.trim()) return version;
  } catch {
    // Автономный бандл может поставляться без package.json.
  }
  return '0.0.0';
}

/** Точка входа отдельного процесса. Для встраивания используй createMcpServerAdapter. */
export async function runStdioServer(
  label: string,
  packageUrl: URL,
  prepare: () => Promise<PreparedServer>
): Promise<void> {
  let logger: PreparedServer['logger'] | undefined;
  let stage = 'подготовка зависимостей';
  try {
    const server = await prepare();
    logger = server.logger;
    logger.info(`Запуск ${label} MCP сервера...`);
    stage = 'инициализация реестров';
    const options = server.options();
    stage = 'запуск адаптера';
    const adapter = createMcpServerAdapter({
      ...options,
      logger,
      version: packageVersion(packageUrl),
    });
    await adapter.start();
    logger.info(`${label} MCP сервер успешно запущен`);
    logger.info('Ожидание запросов от MCP клиента...');
  } catch {
    // Сообщение и стек произвольного исключения могут содержать конфигурацию клиента.
    const message = `Критическая ошибка при запуске сервера: ${label}, ${stage}`;
    if (logger) logger.error(message);
    else console.error(`[ERROR] ${message}`);
    process.exit(1);
  }
}
