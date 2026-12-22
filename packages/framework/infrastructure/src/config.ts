import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export type { HttpConfig } from './http/index.js';
export type { LoggerConfig } from './logging/index.js';
export type { ParallelExecutorConfig } from './async/index.js';

/** Сохраняет поведение parseInt для числового префикса. Обе границы включены. */
export function parseBoundedInt(
  value: string | undefined,
  defaultValue: number,
  min: number,
  max: number
): number {
  const parsed = parseInt(value ?? '', 10);
  return parsed >= min && parsed <= max ? parsed : defaultValue;
}

/** Относительный путь задаётся от корня вызывающего сервера. */
export function resolveLogsDir(
  logsDirEnv: string | undefined,
  projectRoot: string,
  serverName: string,
  logsSubdir: string
): string {
  const trimmed = logsDirEnv?.trim();
  if (!trimmed) {
    const cacheBase = process.env['XDG_CACHE_HOME'] || join(homedir(), '.cache');
    return join(cacheBase, serverName, logsSubdir);
  }
  const expanded = trimmed.startsWith('~/') ? join(homedir(), trimmed.slice(2)) : trimmed;
  return resolve(projectRoot, expanded);
}
