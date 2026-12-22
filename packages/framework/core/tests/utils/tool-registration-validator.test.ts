import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getScriptDir,
  runValidation,
  validateToolRegistration,
  type ToolValidatorConfig,
} from '../../src/utils/tool-registration-validator.js';

let config: ToolValidatorConfig;

beforeEach(async () => {
  config = {
    serverName: 'example',
    srcPath: await mkdtemp(join(tmpdir(), 'tool-registration-')),
    toolsPath: 'tools',
    toolClasses: [],
  };
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(config.srcPath, { recursive: true, force: true });
});

async function addFile(relativePath: string): Promise<string> {
  const file = join(config.srcPath, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, '');
  return file;
}

describe('validateToolRegistration', () => {
  it('учитывает base только внутри проверяемого каталога', async () => {
    await addFile('base/project/operations/load.operation.ts');
    const result = await validateToolRegistration({
      ...config,
      srcPath: join(config.srcPath, 'base/project'),
      operationsPath: 'operations',
      operationClasses: [{ name: 'LoadOperation' }],
    });
    expect(result.unregisteredOperations).toEqual([]);
  });

  it('сопоставляет вложенные файлы с именами классов и дополняет стандартные исключения', async () => {
    for (const dir of ['tools', 'operations']) {
      const suffix = dir === 'tools' ? 'tool' : 'operation';
      await addFile(`${dir}/api/get-item.${suffix}.ts`);
      await addFile(`${dir}/base/abstract-item.${suffix}.ts`);
      await addFile(`${dir}/generated/auto-item.${suffix}.ts`);
      if (dir === 'tools') await addFile('tools/123.tool.ts');
      await addFile(`${dir}/other.${suffix}.test.ts`);
    }
    const tool = await addFile('tools/api/update-item-v2.tool.ts');
    const operation = await addFile('operations/api/save-item.operation.ts');

    const report = await validateToolRegistration({
      ...config,
      toolClasses: [{ name: 'GetItemTool', METADATA: { name: 'example_get_item' } }],
      toolExcludePatterns: [/generated$/],
      operationsPath: 'operations',
      operationClasses: [{ name: 'GetItemOperation' }],
      operationExcludePatterns: [/auto-item\.operation\.ts$/],
    });

    expect(report).toEqual({
      success: false,
      unregisteredTools: [`UpdateItemV2Tool (${tool})`],
      unregisteredOperations: [`SaveItemOperation (${operation})`],
      safetyErrors: [],
      safetyWarnings: [],
      stats: { totalTools: 1, totalOperations: 1, toolsWithConsent: 0 },
    });
  });

  it('снимает ошибку регистрации после добавления единственного пропущенного класса', async () => {
    const path = await addFile('tools/get-item.tool.ts');
    expect(await validateToolRegistration(config)).toMatchObject({
      success: false,
      unregisteredTools: [`GetItemTool (${path})`],
    });
    const registered = await validateToolRegistration({
      ...config,
      toolClasses: [{ name: 'GetItemTool' }],
    });
    expect(registered).toMatchObject({ success: true, unregisteredTools: [] });
  });

  it('пропускает проверку только без обоих параметров операций', async () => {
    expect(await validateToolRegistration(config)).toMatchObject({
      success: true,
      unregisteredOperations: [],
    });
  });

  it.each([
    { operationsPath: 'operations' },
    { operationClasses: [] },
    { operationsPath: ' ', operationClasses: [] },
  ])('отклоняет неполную конфигурацию операций: %j', async (options) => {
    const report = await validateToolRegistration({ ...config, ...options });
    expect(report.success).toBe(false);
    expect(report.unregisteredOperations).toEqual([
      expect.stringMatching(/operationsPath.*operationClasses/),
    ]);
  });

  it('отклоняет пустой реестр и принимает полный', async () => {
    const path = await addFile('operations/load.operation.ts');
    const options = { ...config, operationsPath: 'operations' };
    expect(
      await validateToolRegistration({ ...options, operationClasses: [{ name: 'LoadOperation' }] })
    ).toMatchObject({
      success: true,
      unregisteredOperations: [],
    });
    expect(await validateToolRegistration({ ...options, operationClasses: [] })).toMatchObject({
      success: false,
      unregisteredOperations: [`LoadOperation (${path})`],
    });
  });

  it('различает ошибку чтения и отсутствие файлов после исключений', async () => {
    const options = { ...config, operationsPath: 'operations', operationClasses: [] };
    const missing = await validateToolRegistration(options);
    expect(missing.success).toBe(false);
    expect(missing.unregisteredOperations).toEqual([expect.stringMatching(/ENOENT.*operations/)]);
    await addFile('operations/base/load.operation.ts');
    const empty = await validateToolRegistration(options);
    expect(empty.success).toBe(false);
    expect(empty.unregisteredOperations).toEqual([expect.stringContaining('*.operation.ts')]);
  });

  it('сообщает об обоих расхождениях даже при равном числе файлов и классов', async () => {
    const path = await addFile('operations/load.operation.ts');
    const report = await validateToolRegistration({
      ...config,
      operationsPath: 'operations',
      operationClasses: [{ name: 'SaveOperation' }],
    });
    expect(report.success).toBe(false);
    expect(report.unregisteredOperations).toEqual([
      `LoadOperation (${path})`,
      expect.stringContaining('SaveOperation'),
    ]);
  });

  it('отклоняет дубли имён файлов и классов независимо друг от друга', async () => {
    await addFile('operations/a/load.operation.ts');
    await addFile('operations/b/load.operation.ts');
    await addFile('operations/save.operation.ts');
    const report = await validateToolRegistration({
      ...config,
      operationsPath: 'operations',
      operationClasses: [
        { name: 'LoadOperation' },
        { name: 'SaveOperation' },
        { name: 'SaveOperation' },
      ],
    });
    expect(report.success).toBe(false);
    expect(report.unregisteredOperations).toHaveLength(2);
    expect(report.unregisteredOperations).toEqual(
      expect.arrayContaining([
        expect.stringContaining('LoadOperation'),
        expect.stringContaining('SaveOperation'),
      ])
    );
  });

  it('не пропускает файл, имя которого нельзя сопоставить с классом', async () => {
    await addFile('operations/load.operation.ts');
    const invalid = await addFile('operations/123.operation.ts');
    const report = await validateToolRegistration({
      ...config,
      operationsPath: 'operations',
      operationClasses: [{ name: 'LoadOperation' }],
    });
    expect(report.success).toBe(false);
    expect(report.unregisteredOperations).toEqual([expect.stringContaining(invalid)]);
  });

  it('требует согласия на изменение, даже если внутри слова встречается get', async () => {
    const report = await validateToolRegistration({
      ...config,
      toolClasses: [
        { name: 'DeleteTargetTool', METADATA: { name: 'DELETE_target_item' } },
        { name: 'BatchTool', METADATA: { name: 'batch_send', requiresExplicitUserConsent: false } },
        {
          name: 'UpdateTool',
          METADATA: { name: 'update_item', requiresExplicitUserConsent: true },
        },
        { name: 'PreviewTool', METADATA: { name: 'delete_preview', isHelper: true } },
        { name: 'LegacyTool' },
      ],
    });

    expect(report.success).toBe(false);
    expect(report.safetyErrors).toEqual([
      expect.stringMatching(
        /DELETE_target_item.*requiresExplicitUserConsent: true\s+Class: DeleteTargetTool/
      ),
      expect.stringMatching(/batch_send.*requiresExplicitUserConsent: true\s+Class: BatchTool/),
    ]);
    expect(report.safetyWarnings).toEqual([]);
    expect(report.stats).toEqual({ totalTools: 5, totalOperations: 0, toolsWithConsent: 1 });
  });

  it('даёт приоритет чтению в начале и середине имени; предупреждение не блокирует успех', async () => {
    const report = await validateToolRegistration({
      ...config,
      toolClasses: [
        { name: 'StatusTool', METADATA: { name: 'example_GET_bulk_status' } },
        { name: 'ListTool', METADATA: { name: 'list_updates', requiresExplicitUserConsent: true } },
      ],
    });

    expect(report.success).toBe(true);
    expect(report.safetyErrors).toEqual([]);
    expect(report.safetyWarnings).toEqual([
      expect.stringMatching(/list_updates.*Read-only.*\s+Class: ListTool/),
    ]);
  });

  it('позволяет серверу заменить оба списка паттернов или отключить эвристику', async () => {
    const options = {
      ...config,
      toolClasses: [
        { name: 'EraseTool', METADATA: { name: 'erase_item' } },
        { name: 'InspectTool', METADATA: { name: 'inspect_erase_status' } },
        { name: 'DeleteTool', METADATA: { name: 'delete_item' } },
        { name: 'GetTool', METADATA: { name: 'get_item', requiresExplicitUserConsent: true } },
      ],
    };
    const custom = await validateToolRegistration({
      ...options,
      destructivePatterns: ['erase'],
      readOnlyPatterns: ['inspect'],
    });
    expect(custom.safetyErrors).toEqual([expect.stringContaining('Class: EraseTool')]);
    expect(custom.safetyWarnings).toEqual([]);

    const disabled = await validateToolRegistration({
      ...options,
      destructivePatterns: [],
      readOnlyPatterns: [],
    });
    expect(disabled).toMatchObject({ success: true, safetyErrors: [], safetyWarnings: [] });
  });
});

describe('runValidation', () => {
  function captureOutput() {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const exit = vi.spyOn(process, 'exit').mockImplementation((code) => {
      throw new Error(`exit ${code}`);
    });
    return { log, error, warn, exit };
  }

  it('выводит все категории ошибок перед выходом с кодом 1', async () => {
    const tool = await addFile('tools/load.tool.ts');
    const operation = await addFile('operations/load.operation.ts');
    const { log, error } = captureOutput();
    await expect(
      runValidation({
        ...config,
        toolClasses: [{ name: 'DeleteTool', METADATA: { name: 'delete_item' } }],
        operationsPath: 'operations',
        operationClasses: [],
      })
    ).rejects.toThrow('exit 1');
    expect(error).toHaveBeenCalledWith(expect.stringContaining(`LoadTool (${tool})`));
    expect(error).toHaveBeenCalledWith(expect.stringContaining(`LoadOperation (${operation})`));
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Class: DeleteTool'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining('Все проверки пройдены'));
  });

  it('при предупреждении печатает статистику зарегистрированных классов', async () => {
    await addFile('operations/find.operation.ts');
    const { log, error, warn, exit } = captureOutput();
    await runValidation({
      ...config,
      toolClasses: [
        { name: 'FindTool', METADATA: { name: 'find_item', requiresExplicitUserConsent: true } },
        { name: 'PingTool' },
      ],
      operationsPath: 'operations',
      operationClasses: [{ name: 'FindOperation' }],
    });
    expect(exit).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Class: FindTool'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Tools: 2'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Operations: 1'));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('requiresExplicitUserConsent: 1'));
  });

  it('не выводит строку операций для сервера без операций', async () => {
    const { log, warn } = captureOutput();
    await runValidation(config);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Все проверки пройдены'));
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining('Operations:'));
    expect(warn).not.toHaveBeenCalled();
  });
});

it('getScriptDir декодирует пробелы и # в пути ESM-скрипта', () => {
  const dir = join(config.srcPath, 'scripts #1');
  expect(getScriptDir(pathToFileURL(join(dir, 'validate.ts')).href)).toBe(dir);
});
