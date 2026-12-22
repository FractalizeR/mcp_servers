/**
 * MCP Tool для получения справочника резолюций задач
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { ResolutionWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetResolutionsParamsSchema } from './get-resolutions.schema.js';

import { GET_RESOLUTIONS_TOOL_METADATA } from './get-resolutions.metadata.js';

export class GetResolutionsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetResolutionsParamsSchema
> {
  static override readonly METADATA = GET_RESOLUTIONS_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetResolutionsParamsSchema {
    return GetResolutionsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetResolutionsParamsSchema>
  ): Promise<ToolResult> {
    const { fields } = validatedInput;

    try {
      this.logger.info('Получение справочника резолюций задач');

      const result = await this.facade.getResolutions();

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        ResolutionWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          resolutions: filtered,
          count: filtered.length,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении справочника резолюций задач', error);
    }
  }
}
