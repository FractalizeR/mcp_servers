/**
 * Core types for MCP CLI Framework
 * @packageDocumentation
 */

// Re-export client-related types.
// Note: MCPClientServerConfig / MCPClientConfig — internal-only (используются
// внутри ConfigurableConnector для типизации raw-JSON/TOML структур). НЕ
// re-export.
export {
  type MCPClientInfo,
  type ConnectionStatus,
  type PromptType,
  type ConfigPromptDefinition,
  type ConfigManagerOptions,
} from './types/client.types.js';

// Re-export launch spec
export { type ServerLaunchSpec, type GetLaunchSpecResult } from './types/launch.types.js';

// Import for use in this file's type definitions
import type { ConnectionStatus, ConfigPromptDefinition } from './types/client.types.js';
import type { ServerLaunchSpec } from './types/launch.types.js';
import type { MCPConnector } from './connectors/base/connector.interface.js';
import type { ConfigManager } from './utils/config-manager.js';

/**
 * Опции для команды connect
 *
 * @template TDomainConfig - Тип доменной конфигурации MCP сервера (произвольный объект)
 */
export interface ConnectCommandOptions<TDomainConfig extends object> {
  /** Реестр коннекторов */
  registry: IConnectorRegistry;

  /** Менеджер конфигурации */
  configManager: ConfigManager<TDomainConfig>;

  /** Промпты для сбора доменной конфигурации */
  configPrompts: ConfigPromptDefinition<TDomainConfig>[];

  /**
   * Адаптер: доменная конфигурация → спецификация запуска MCP сервера.
   * Framework не знает структуру `TDomainConfig`, эта функция превращает её в
   * `{ command, args, env }` для записи в конфиг клиента.
   */
  buildServerLaunch: (config: TDomainConfig) => ServerLaunchSpec;

  /** CLI опции (из commander) */
  cliOptions?: {
    client?: string;
  };
}

/**
 * Интерфейс для реестра MCP коннекторов
 * @internal - используется только для типизации command options
 */
export interface IConnectorRegistry {
  register(connector: MCPConnector): void;
  get(name: string): MCPConnector | undefined;
  getAll(): MCPConnector[];
  findInstalled(): Promise<MCPConnector[]>;
  checkAllStatuses(): Promise<Map<string, ConnectionStatus>>;
}

// Re-export MCPConnector for convenience
export type { MCPConnector };

/**
 * Статус результата одной проверки.
 *
 * - `ok`   — проверка пройдена.
 * - `warn` — есть подозрение/неполные данные, но не блокер
 *            (например, путь выглядит относительным, файл конфига отсутствует).
 * - `fail` — проблема, из-за которой сервер точно не заработает.
 * - `skip` — проверка пропущена по объективным причинам (например, сервер не
 *            подключен к этому клиенту, нет данных для проверки).
 *            `skip` не учитывается в `summary.fail/warn/ok`.
 */
export type DoctorCheckStatus = 'ok' | 'warn' | 'fail' | 'skip';

/**
 * Результат выполнения одной проверки.
 */
export interface DoctorCheckResult {
  /** Итоговый статус. */
  status: DoctorCheckStatus;

  /** Человекочитаемое сообщение о результате. */
  message: string;

  /** Многострочные детали (например, путь к файлу, версия). Опционально. */
  details?: string[];

  /** Рекомендация по исправлению. Для `warn`/`fail`. Опционально. */
  hint?: string;
}

/**
 * Описание одной проверки.
 *
 * `run` — асинхронная функция, выполняющая проверку. Не должна выбрасывать
 * исключений (любое исключение перехватывается `doctorCommand` и трактуется
 * как `fail`).
 */
export interface DoctorCheck {
  /** Короткое имя проверки для вывода (например, `bundle-accessible`). */
  name: string;

  /** Развёрнутое описание того, что проверяется. */
  description: string;

  /**
   * Опциональная группа для визуальной группировки в выводе
   * (например, имя клиента `Claude Code` или домен `Yandex Tracker`).
   */
  group?: string;

  /** Функция выполнения проверки. */
  run: () => Promise<DoctorCheckResult>;
}

/**
 * Агрегированный отчёт о всех проверках.
 */
export interface DoctorReport {
  /**
   * Результаты проверок в детерминированном порядке (соответствует порядку,
   * в котором проверки были собраны: client-level → extraChecks).
   */
  checks: Array<{ check: DoctorCheck; result: DoctorCheckResult }>;

  /**
   * Сводка по статусам (без учёта `skip`).
   */
  summary: {
    ok: number;
    warn: number;
    fail: number;
    skip: number;
  };
}

/**
 * Опции для команды `doctor`.
 */
export interface DoctorCommandOptions {
  /** Реестр коннекторов MCP клиентов. */
  registry: IConnectorRegistry;

  /**
   * Дополнительные доменные проверки (например, валидация бандла сервера,
   * проверка локальной конфигурации). Выполняются параллельно с client-level.
   */
  extraChecks?: DoctorCheck[];
}
