import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { RemovePageAccessParamsSchema } from './remove-page-access.schema.js';
import { REMOVE_PAGE_ACCESS_TOOL_METADATA } from './remove-page-access.metadata.js';

export class RemovePageAccessTool extends ValidatedTool<
  YandexWikiFacade,
  typeof RemovePageAccessParamsSchema
> {
  static override readonly METADATA = REMOVE_PAGE_ACCESS_TOOL_METADATA;

  protected override getParamsSchema(): typeof RemovePageAccessParamsSchema {
    return RemovePageAccessParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof RemovePageAccessParamsSchema>
  ): Promise<ToolResult> {
    const { idx, access_id, prevent_selflock } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление доступа к странице', 1);

      await this.facade.deletePageAccess({
        idx,
        access_id,
        ...(prevent_selflock !== undefined && { prevent_selflock }),
      });

      return this.formatSuccess({ idx, access_id });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении доступа ${access_id} страницы: ${idx}`, error);
    }
  }
}
