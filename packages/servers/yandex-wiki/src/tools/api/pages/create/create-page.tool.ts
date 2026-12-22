import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { CreatePageParamsSchema } from './create-page.schema.js';
import { CREATE_PAGE_TOOL_METADATA } from './create-page.metadata.js';
export class CreatePageTool extends ValidatedTool<YandexWikiFacade, typeof CreatePageParamsSchema> {
  static override readonly METADATA = CREATE_PAGE_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreatePageParamsSchema {
    return CreatePageParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreatePageParamsSchema>
  ): Promise<ToolResult> {
    const { page_type, slug, title, content, grid_format, fields, is_silent } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Создание страницы', 1);

      const page = await this.facade.createPage({
        data: {
          page_type,
          slug,
          title,
          ...(content !== undefined && { content }),
          ...(grid_format !== undefined && { grid_format }),
        },
        ...(fields !== undefined && { fields }),
        ...(is_silent !== undefined && { is_silent }),
      });

      return this.formatSuccess({
        message: `Страница "${title}" успешно создана`,
        page,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при создании страницы: ${slug}`, error);
    }
  }
}
