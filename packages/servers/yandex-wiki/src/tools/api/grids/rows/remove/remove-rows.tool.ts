import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { RemoveRowsParamsSchema } from './remove-rows.schema.js';
import { REMOVE_ROWS_TOOL_METADATA } from './remove-rows.metadata.js';
export class RemoveRowsTool extends ValidatedTool<YandexWikiFacade, typeof RemoveRowsParamsSchema> {
  static override readonly METADATA = REMOVE_ROWS_TOOL_METADATA;

  protected override getParamsSchema(): typeof RemoveRowsParamsSchema {
    return RemoveRowsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof RemoveRowsParamsSchema>
  ): Promise<ToolResult> {
    const { idx, row_ids, revision } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление строк', row_ids.length);

      const grid = await this.facade.removeRows(idx, {
        row_ids,
        ...(revision !== undefined && { revision }),
      });

      return this.formatSuccess({
        message: `Удалено ${row_ids.length} строк из таблицы ${idx}`,
        grid,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении строк из таблицы: ${idx}`, error);
    }
  }
}
