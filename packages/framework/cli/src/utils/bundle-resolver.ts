import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

interface BundleLocation {
  /** import.meta.url вызывающего сервера. */
  moduleUrl: string;
  packageSpecifier: string;
  relativePath: string;
  serverName: string;
}

/** Сначала проверяет exports пакета, затем путь относительно модуля сервера. */
export function resolveServerBundle(location: BundleLocation): string {
  const { moduleUrl, packageSpecifier, relativePath, serverName } = location;
  let primaryError: string;
  try {
    const resolved = createRequire(moduleUrl).resolve(packageSpecifier);
    if (existsSync(resolved)) {
      return resolved;
    }
    primaryError = `файл не найден по пути ${resolved}`;
  } catch (err) {
    primaryError = err instanceof Error ? err.message : String(err);
  }

  const fallbackPath = fileURLToPath(new URL(relativePath, moduleUrl));
  if (existsSync(fallbackPath)) {
    return fallbackPath;
  }

  throw new Error(
    `Не удалось найти бандл MCP сервера ${serverName}.\n` +
      `  Primary (npm resolve ${packageSpecifier}): ${primaryError}\n` +
      `  Fallback (relative): ${fallbackPath} — файл не существует.\n` +
      'Убедитесь, что пакет собран (`npm run build`) или переустановлен глобально.'
  );
}
