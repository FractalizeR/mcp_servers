import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { UpdatePageAccessParamsSchema } from './update-page-access.schema.js';
import { UPDATE_PAGE_ACCESS_TOOL_METADATA } from './update-page-access.metadata.js';

export class UpdatePageAccessTool extends ValidatedTool<
  YandexWikiFacade,
  typeof UpdatePageAccessParamsSchema
> {
  static override readonly METADATA = UPDATE_PAGE_ACCESS_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdatePageAccessParamsSchema {
    return UpdatePageAccessParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdatePageAccessParamsSchema>
  ): Promise<ToolResult> {
    const { idx, access_id, role, inheritance, prevent_selflock } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Изменение доступа к странице', 1);

      const access = await this.facade.updatePageAccess({
        idx,
        access_id,
        data: {
          role,
          ...(inheritance !== undefined && { inheritance }),
        },
        ...(prevent_selflock !== undefined && { prevent_selflock }),
      });

      return this.formatSuccess({ idx, access });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при изменении доступа ${access_id} страницы: ${idx}`, error);
    }
  }
}
