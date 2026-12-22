/**
 * MCP Tool для получения справочника приоритетов задач
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { PriorityWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetPrioritiesParamsSchema } from './get-priorities.schema.js';

import { GET_PRIORITIES_TOOL_METADATA } from './get-priorities.metadata.js';

export class GetPrioritiesTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetPrioritiesParamsSchema
> {
  static override readonly METADATA = GET_PRIORITIES_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetPrioritiesParamsSchema {
    return GetPrioritiesParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetPrioritiesParamsSchema>
  ): Promise<ToolResult> {
    const { fields } = validatedInput;

    try {
      this.logger.info('Получение справочника приоритетов задач');

      const result = await this.facade.getPriorities();

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        PriorityWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          priorities: filtered,
          count: filtered.length,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении справочника приоритетов задач', error);
    }
  }
}
