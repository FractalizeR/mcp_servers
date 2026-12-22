import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { PageWithUnknownFields } from '#wiki_api/entities/index.js';
import { GetPageParamsSchema } from './get-page.schema.js';
import { GET_PAGE_TOOL_METADATA } from './get-page.metadata.js';
import { filterFields } from '../../../shared/filter-fields.js';
export class GetPageTool extends ValidatedTool<YandexWikiFacade, typeof GetPageParamsSchema> {
  static override readonly METADATA = GET_PAGE_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetPageParamsSchema {
    return GetPageParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetPageParamsSchema>
  ): Promise<ToolResult> {
    const { slug, fields, raise_on_redirect, revision_id, responseFields } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Получение страницы', 1);

      const page = await this.facade.getPage({
        slug,
        ...(fields !== undefined && { fields }),
        ...(raise_on_redirect !== undefined && { raise_on_redirect }),
        ...(revision_id !== undefined && { revision_id }),
      });

      // Filter response fields if specified
      const filteredPage = filterFields<PageWithUnknownFields>(page, responseFields);

      return this.formatSuccess({
        page: filteredPage,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении страницы: ${slug}`, error);
    }
  }
}
