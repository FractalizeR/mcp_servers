/**
 * Универсальный валидатор регистрации Tools
 *
 * Проверяет:
 * 1. Что все Tool классы зарегистрированы в definitions
 * 2. Корректность флага requiresExplicitUserConsent
 * 3. Взаимно однозначное соответствие файлов и классов Operations
 *
 * Используется всеми MCP серверами через конфигурацию.
 */

import { readdir } from 'node:fs/promises';
import { basename, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Интерфейс для Tool класса с метаданными
 */
export interface ToolClassWithMetadata {
  name: string;
  METADATA?: {
    name: string;
    requiresExplicitUserConsent?: boolean;
    isHelper?: boolean;
  };
}

/**
 * Интерфейс для Operation класса
 */
export interface OperationClass {
  name: string;
}

/**
 * Конфигурация валидатора
 */
export interface ToolValidatorConfig {
  /** Название сервера для сообщений */
  serverName: string;

  /** Путь к директории src относительно скрипта */
  srcPath: string;

  /** Путь к директории tools относительно src */
  toolsPath: string;

  /** Массив зарегистрированных Tool классов */
  toolClasses: readonly ToolClassWithMetadata[];

  /** Паттерны для исключения из поиска tools */
  toolExcludePatterns?: RegExp[];

  /** Паттерны деструктивных операций (требуют consent) */
  destructivePatterns?: string[];

  /** Паттерны read-only операций (не требуют consent) */
  readOnlyPatterns?: string[];

  /** Для серверов с операциями задаётся вместе с operationsPath */
  operationClasses?: readonly OperationClass[];

  /** Опционально: путь к директории operations относительно src */
  operationsPath?: string;

  /** Опционально: паттерны для исключения из поиска operations */
  operationExcludePatterns?: RegExp[];
}

/**
 * Результат валидации флагов безопасности
 */
export interface SafetyValidationResult {
  errors: string[];
  warnings: string[];
}

/**
 * Полный результат валидации регистрации
 */
export interface ToolValidationResult {
  success: boolean;
  unregisteredTools: string[];
  unregisteredOperations: string[];
  safetyErrors: string[];
  safetyWarnings: string[];
  stats: {
    totalTools: number;
    totalOperations: number;
    toolsWithConsent: number;
  };
}

/**
 * Рекурсивный поиск файлов по паттерну
 */
async function findFiles(
  dir: string,
  pattern: RegExp,
  excludePatterns: RegExp[],
  readErrors?: string[]
): Promise<string[]> {
  const results: string[] = [];

  try {
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);

      // Проверка на исключения
      if (entry.isDirectory() && entry.name === 'base') continue;
      if (excludePatterns.some((p) => p.test(fullPath))) continue;

      if (entry.isDirectory()) {
        const subResults = await findFiles(fullPath, pattern, excludePatterns, readErrors);
        results.push(...subResults);
      } else if (entry.isFile() && pattern.test(entry.name)) {
        results.push(fullPath);
      }
    }
  } catch (error) {
    readErrors?.push(`Ошибка обхода ${dir}: ${String(error)}`);
  }

  return results;
}

/**
 * Извлечение имени класса из пути к файлу
 * Пример: 'src/tools/tasks/get-task.tool.ts' → 'GetTaskTool'
 */
function extractClassName(filePath: string, suffix: 'operation' | 'tool'): string | null {
  const pattern =
    suffix === 'operation'
      ? /^([a-z][a-z0-9-]*)\.operation\.ts$/i
      : /([a-z][a-z0-9-]+)\.tool\.ts$/i;
  const kebabName = basename(filePath).match(pattern)?.[1];
  if (!kebabName) return null;

  // Конвертируем kebab-case в PascalCase
  const pascalName = kebabName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');

  return pascalName + suffix.charAt(0).toUpperCase() + suffix.slice(1);
}

/**
 * Проверка регистрации Tools
 */
async function findUnregisteredTools(config: ToolValidatorConfig): Promise<string[]> {
  const toolsDir = resolve(config.srcPath, config.toolsPath);

  const defaultExcludes = [/base-tool\.ts$/];
  const excludePatterns = [...defaultExcludes, ...(config.toolExcludePatterns ?? [])];

  const toolFiles = await findFiles(toolsDir, /\.tool\.ts$/, excludePatterns);

  const registeredTools = config.toolClasses.map((ToolClass) => ToolClass.name);
  const unregisteredTools: string[] = [];

  for (const filePath of toolFiles) {
    const className = extractClassName(filePath, 'tool');
    if (className && !registeredTools.includes(className)) {
      unregisteredTools.push(`${className} (${filePath})`);
    }
  }

  return unregisteredTools;
}

function compareOperations(files: string[], classes: readonly OperationClass[]): string[] {
  const errors: string[] = [];
  const registered = new Set<string>();
  for (const { name } of classes) {
    if (registered.has(name)) errors.push(`Повторная регистрация: ${name}`);
    registered.add(name);
  }

  const byName = new Map<string, string>();
  for (const file of files) {
    const name = extractClassName(file, 'operation');
    if (!name) {
      errors.push(`Некорректное имя файла операции: ${file}`);
      continue;
    }
    const previous = byName.get(name);
    if (previous) errors.push(`Два файла для ${name}: ${previous}, ${file}`);
    byName.set(name, file);
    if (!registered.has(name)) errors.push(`${name} (${file})`);
  }

  for (const name of registered) {
    if (!byName.has(name)) errors.push(`Нет файла для зарегистрированной операции: ${name}`);
  }
  return errors;
}

async function findUnregisteredOperations(config: ToolValidatorConfig): Promise<string[]> {
  const { operationsPath, operationClasses } = config;
  if (operationsPath === undefined && operationClasses === undefined) return [];
  if (!operationsPath?.trim() || !operationClasses) {
    return ['Для проверки операций укажи operationsPath и operationClasses вместе'];
  }

  const dir = resolve(config.srcPath, operationsPath);
  const excludes = [/base-operation\.ts$/, ...(config.operationExcludePatterns ?? [])];
  const readErrors: string[] = [];
  const files = await findFiles(dir, /\.operation\.ts$/, excludes, readErrors);
  if (readErrors.length > 0) return readErrors;
  if (files.length === 0) return [`В ${dir} не найдено файлов *.operation.ts`];
  return compareOperations(files, operationClasses);
}

/**
 * Валидация флага requiresExplicitUserConsent
 */
function validateSafetyFlags(config: ToolValidatorConfig): SafetyValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Дефолтные паттерны
  const destructivePatterns = config.destructivePatterns ?? ['update', 'delete', 'bulk', 'batch'];
  const readOnlyPatterns = config.readOnlyPatterns ?? ['get', 'find', 'search', 'list'];

  for (const ToolClass of config.toolClasses) {
    const metadata = ToolClass.METADATA;
    if (!metadata) continue;

    const { name, requiresExplicitUserConsent, isHelper } = metadata;

    // Пропускаем helper tools (они не работают с данными)
    if (isHelper) continue;

    const nameLower = name.toLowerCase();

    // Проверка 1: Деструктивные операции должны иметь флаг
    // Исключаем read-only операции — проверяем наличие read-only паттерна как отдельного слова (с _ вокруг)
    // Например: "fr_yandex_tracker_get_bulk_change_status" содержит "_get_" → read-only
    const isDestructive = destructivePatterns.some((pattern) => nameLower.includes(pattern));
    const isReadOnly = readOnlyPatterns.some(
      (pattern) => nameLower.includes(`_${pattern}_`) || nameLower.startsWith(`${pattern}_`)
    );

    if (isDestructive && !isReadOnly) {
      if (!requiresExplicitUserConsent) {
        errors.push(
          `❌ ${name}: Tool с изменением данных ДОЛЖЕН иметь requiresExplicitUserConsent: true\n` +
            `   Class: ${ToolClass.name}`
        );
      }
    }

    // Проверка 2: Read-only операции НЕ должны иметь флаг
    if (isReadOnly) {
      if (requiresExplicitUserConsent) {
        warnings.push(
          `⚠️  ${name}: Read-only tool имеет requiresExplicitUserConsent: true (возможно ошибка?)\n` +
            `   Class: ${ToolClass.name}`
        );
      }
    }
  }

  return { errors, warnings };
}

/**
 * Основная функция валидации
 */
export async function validateToolRegistration(
  config: ToolValidatorConfig
): Promise<ToolValidationResult> {
  const [unregisteredTools, unregisteredOperations] = await Promise.all([
    findUnregisteredTools(config),
    findUnregisteredOperations(config),
  ]);

  const safetyValidation = validateSafetyFlags(config);

  const toolsWithConsent = config.toolClasses.filter(
    (t) => t.METADATA?.requiresExplicitUserConsent
  ).length;

  return {
    success:
      unregisteredTools.length === 0 &&
      unregisteredOperations.length === 0 &&
      safetyValidation.errors.length === 0,
    unregisteredTools,
    unregisteredOperations,
    safetyErrors: safetyValidation.errors,
    safetyWarnings: safetyValidation.warnings,
    stats: {
      totalTools: config.toolClasses.length,
      totalOperations: config.operationClasses?.length ?? 0,
      toolsWithConsent,
    },
  };
}

/**
 * Запуск валидации с выводом в консоль и exit code
 */
export async function runValidation(config: ToolValidatorConfig): Promise<void> {
  console.log(`🔍 Проверка регистрации компонентов ${config.serverName}...\n`);

  const result = await validateToolRegistration(config);
  let hasErrors = false;

  // Проверка регистрации Tools
  if (result.unregisteredTools.length > 0) {
    hasErrors = true;
    console.error('❌ Незарегистрированные Tools:');
    result.unregisteredTools.forEach((tool) => console.error(`   - ${tool}`));
    console.error(
      `\n💡 Добавь их в packages/servers/${config.serverName}/src/composition-root/definitions/tool-definitions.ts\n`
    );
  }

  // Проверка регистрации Operations
  if (result.unregisteredOperations.length > 0) {
    hasErrors = true;
    console.error('❌ Ошибки регистрации Operations:');
    result.unregisteredOperations.forEach((op) => console.error(`   - ${op}`));
    console.error(
      `\n💡 Проверь packages/servers/${config.serverName}/src/composition-root/definitions/operation-definitions.ts\n`
    );
  }

  // Проверка флага requiresExplicitUserConsent
  if (result.safetyErrors.length > 0) {
    hasErrors = true;
    console.error('❌ Ошибки в флагах requiresExplicitUserConsent:\n');
    result.safetyErrors.forEach((error) => console.error(`${error}\n`));
    console.error('💡 Добавь requiresExplicitUserConsent: true в METADATA опасных tools\n');
  }

  // Предупреждения (не блокируют выполнение)
  if (result.safetyWarnings.length > 0) {
    console.warn('⚠️  Предупреждения о флагах requiresExplicitUserConsent:\n');
    result.safetyWarnings.forEach((warning) => console.warn(`${warning}\n`));
  }

  if (hasErrors) {
    process.exit(1);
  }

  console.log('✅ Все проверки пройдены');
  console.log(`   Tools: ${result.stats.totalTools}`);
  if (result.stats.totalOperations > 0) {
    console.log(`   Operations: ${result.stats.totalOperations}`);
  }
  console.log(`   Tools с requiresExplicitUserConsent: ${result.stats.toolsWithConsent}`);
}

/**
 * Получить путь к директории скрипта (для ESM модулей)
 */
export function getScriptDir(importMetaUrl: string): string {
  return dirname(fileURLToPath(importMetaUrl));
}
