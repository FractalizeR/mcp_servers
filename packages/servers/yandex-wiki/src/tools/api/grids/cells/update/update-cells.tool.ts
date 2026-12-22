import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { UpdateCellsParamsSchema } from './update-cells.schema.js';
import { UPDATE_CELLS_TOOL_METADATA } from './update-cells.metadata.js';
export class UpdateCellsTool extends ValidatedTool<
  YandexWikiFacade,
  typeof UpdateCellsParamsSchema
> {
  static override readonly METADATA = UPDATE_CELLS_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateCellsParamsSchema {
    return UpdateCellsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateCellsParamsSchema>
  ): Promise<ToolResult> {
    const { idx, cells, revision } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Обновление ячеек', cells.length);

      const grid = await this.facade.updateCells(idx, {
        cells,
        ...(revision !== undefined && { revision }),
      });

      return this.formatSuccess({
        message: `Обновлено ${cells.length} ячеек в таблице ${idx}`,
        grid,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при обновлении ячеек в таблице: ${idx}`, error);
    }
  }
}
