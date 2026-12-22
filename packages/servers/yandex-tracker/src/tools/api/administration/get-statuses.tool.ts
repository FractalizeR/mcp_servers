/**
 * MCP Tool для получения справочника статусов задач
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { StatusWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetStatusesParamsSchema } from './get-statuses.schema.js';

import { GET_STATUSES_TOOL_METADATA } from './get-statuses.metadata.js';

export class GetStatusesTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetStatusesParamsSchema
> {
  static override readonly METADATA = GET_STATUSES_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetStatusesParamsSchema {
    return GetStatusesParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetStatusesParamsSchema>
  ): Promise<ToolResult> {
    const { fields } = validatedInput;

    try {
      this.logger.info('Получение справочника статусов задач');

      const result = await this.facade.getStatuses();

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        StatusWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          statuses: filtered,
          count: filtered.length,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении справочника статусов задач', error);
    }
  }
}
