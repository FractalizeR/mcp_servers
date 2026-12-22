import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { DeletePageParamsSchema } from './delete-page.schema.js';
import { DELETE_PAGE_TOOL_METADATA } from './delete-page.metadata.js';
export class DeletePageTool extends ValidatedTool<YandexWikiFacade, typeof DeletePageParamsSchema> {
  static override readonly METADATA = DELETE_PAGE_TOOL_METADATA;

  protected override getParamsSchema(): typeof DeletePageParamsSchema {
    return DeletePageParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof DeletePageParamsSchema>
  ): Promise<ToolResult> {
    const { idx, allow_recursive, recursive } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление страницы', 1);

      const result = await this.facade.deletePage({
        idx,
        ...(allow_recursive !== undefined && { allow_recursive }),
        ...(recursive !== undefined && { recursive }),
      });

      return this.formatSuccess({
        message: `Страница ${idx} успешно удалена`,
        recovery_token: result.recovery_token,
        hint: 'Используйте recovery_token для восстановления страницы',
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении страницы: ${idx}`, error);
    }
  }
}
