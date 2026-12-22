import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { DeleteGridParamsSchema } from './delete-grid.schema.js';
import { DELETE_GRID_TOOL_METADATA } from './delete-grid.metadata.js';
export class DeleteGridTool extends ValidatedTool<YandexWikiFacade, typeof DeleteGridParamsSchema> {
  static override readonly METADATA = DELETE_GRID_TOOL_METADATA;

  protected override getParamsSchema(): typeof DeleteGridParamsSchema {
    return DeleteGridParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof DeleteGridParamsSchema>
  ): Promise<ToolResult> {
    const { idx } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление таблицы', 1);

      await this.facade.deleteGrid(idx);

      return this.formatSuccess({
        message: `Таблица ${idx} успешно удалена. Восстановление невозможно: в отличие от удаления страницы, API удаления таблицы не возвращает recovery_token.`,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении таблицы: ${idx}`, error);
    }
  }
}
