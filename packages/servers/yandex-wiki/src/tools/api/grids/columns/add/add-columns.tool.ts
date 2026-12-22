import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { AddColumnsParamsSchema } from './add-columns.schema.js';
import { ADD_COLUMNS_TOOL_METADATA } from './add-columns.metadata.js';
export class AddColumnsTool extends ValidatedTool<YandexWikiFacade, typeof AddColumnsParamsSchema> {
  static override readonly METADATA = ADD_COLUMNS_TOOL_METADATA;

  protected override getParamsSchema(): typeof AddColumnsParamsSchema {
    return AddColumnsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof AddColumnsParamsSchema>
  ): Promise<ToolResult> {
    const { idx, columns, revision, position } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Добавление колонок', columns.length);

      const grid = await this.facade.addColumns(idx, {
        columns,
        ...(revision !== undefined && { revision }),
        ...(position !== undefined && { position }),
      });

      return this.formatSuccess({
        message: `Добавлено ${columns.length} колонок в таблицу ${idx}`,
        grid,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при добавлении колонок в таблицу: ${idx}`, error);
    }
  }
}
