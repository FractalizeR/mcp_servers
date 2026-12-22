import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { AddRowsParamsSchema } from './add-rows.schema.js';
import { ADD_ROWS_TOOL_METADATA } from './add-rows.metadata.js';
export class AddRowsTool extends ValidatedTool<YandexWikiFacade, typeof AddRowsParamsSchema> {
  static override readonly METADATA = ADD_ROWS_TOOL_METADATA;

  protected override getParamsSchema(): typeof AddRowsParamsSchema {
    return AddRowsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof AddRowsParamsSchema>
  ): Promise<ToolResult> {
    const { idx, rows, revision, position, after_row_id } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Добавление строк', rows.length);

      const grid = await this.facade.addRows(idx, {
        rows,
        ...(revision !== undefined && { revision }),
        ...(position !== undefined && { position }),
        ...(after_row_id !== undefined && { after_row_id }),
      });

      return this.formatSuccess({
        message: `Добавлено ${rows.length} строк в таблицу ${idx}`,
        grid,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при добавлении строк в таблицу: ${idx}`, error);
    }
  }
}
