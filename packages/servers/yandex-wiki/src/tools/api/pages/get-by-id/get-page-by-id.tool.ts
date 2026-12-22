import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { GetPageByIdParamsSchema } from './get-page-by-id.schema.js';
import { GET_PAGE_BY_ID_TOOL_METADATA } from './get-page-by-id.metadata.js';
export class GetPageByIdTool extends ValidatedTool<
  YandexWikiFacade,
  typeof GetPageByIdParamsSchema
> {
  static override readonly METADATA = GET_PAGE_BY_ID_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetPageByIdParamsSchema {
    return GetPageByIdParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetPageByIdParamsSchema>
  ): Promise<ToolResult> {
    const { idx, fields, raise_on_redirect, revision_id } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Получение страницы по ID', 1);

      const page = await this.facade.getPageById({
        idx,
        ...(fields !== undefined && { fields }),
        ...(raise_on_redirect !== undefined && { raise_on_redirect }),
        ...(revision_id !== undefined && { revision_id }),
      });

      return this.formatSuccess({
        page,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении страницы по ID: ${idx}`, error);
    }
  }
}
