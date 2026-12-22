import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { RemoveAllPageAccessParamsSchema } from './remove-all-page-access.schema.js';
import { REMOVE_ALL_PAGE_ACCESS_TOOL_METADATA } from './remove-all-page-access.metadata.js';

export class RemoveAllPageAccessTool extends ValidatedTool<
  YandexWikiFacade,
  typeof RemoveAllPageAccessParamsSchema
> {
  static override readonly METADATA = REMOVE_ALL_PAGE_ACCESS_TOOL_METADATA;

  protected override getParamsSchema(): typeof RemoveAllPageAccessParamsSchema {
    return RemoveAllPageAccessParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof RemoveAllPageAccessParamsSchema>
  ): Promise<ToolResult> {
    const { idx, prevent_selflock } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление всех доступов к странице', 1);

      await this.facade.deleteAllPageAccesses({
        idx,
        ...(prevent_selflock !== undefined && { prevent_selflock }),
      });

      return this.formatSuccess({ idx });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении всех доступов страницы: ${idx}`, error);
    }
  }
}
