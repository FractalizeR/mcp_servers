/**
 * DemoTool - Демонстрационный инструмент
 *
 * ФИКТИВНЫЙ TOOL для демонстрации удобства масштабирования
 *
 * Показывает, что для добавления нового tool нужно:
 * 1. Создать структуру файлов (schema, definition, tool)
 * 2. Добавить класс в composition-root/definitions/tool-definitions.ts
 * 3. Всё остальное происходит АВТОМАТИЧЕСКИ
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { DemoParamsSchema } from './demo.schema.js';

import { DEMO_TOOL_METADATA } from './demo.metadata.js';

export class DemoTool extends ValidatedTool<YandexTrackerFacade, typeof DemoParamsSchema> {
  /**
   * Статические метаданные для compile-time индексации
   */
  static override readonly METADATA = DEMO_TOOL_METADATA;

  protected override getParamsSchema(): typeof DemoParamsSchema {
    return DemoParamsSchema;
  }

  protected override executeValidated(
    validatedInput: ToolInput<typeof DemoParamsSchema>
  ): Promise<ToolResult> {
    const { message } = validatedInput;

    try {
      this.logger.info('DemoTool вызван', { message });

      // Простая демонстрация работы
      const result = {
        status: 'success',
        message: `Демонстрационный ответ: ${message}`,
        timestamp: new Date().toISOString(),
        info: 'Этот tool добавлен для демонстрации масштабируемости',
      };

      return Promise.resolve(this.formatSuccess(result));
    } catch (error: unknown) {
      return Promise.resolve(this.formatError('Ошибка выполнения DemoTool', error));
    }
  }
}
