import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { RemoveColumnsParamsSchema } from './remove-columns.schema.js';
import { REMOVE_COLUMNS_TOOL_METADATA } from './remove-columns.metadata.js';
export class RemoveColumnsTool extends ValidatedTool<
  YandexWikiFacade,
  typeof RemoveColumnsParamsSchema
> {
  static override readonly METADATA = REMOVE_COLUMNS_TOOL_METADATA;

  protected override getParamsSchema(): typeof RemoveColumnsParamsSchema {
    return RemoveColumnsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof RemoveColumnsParamsSchema>
  ): Promise<ToolResult> {
    const { idx, column_slugs, revision } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление колонок', column_slugs.length);

      const grid = await this.facade.removeColumns(idx, {
        column_slugs,
        ...(revision !== undefined && { revision }),
      });

      return this.formatSuccess({
        message: `Удалено ${column_slugs.length} колонок из таблицы ${idx}`,
        grid,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении колонок из таблицы: ${idx}`, error);
    }
  }
}
