/**
 * MCP Tool для получения списка сохранённых фильтров
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { SavedFilterWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetFiltersParamsSchema } from './get-filters.schema.js';

import { GET_FILTERS_TOOL_METADATA } from './get-filters.metadata.js';

export class GetFiltersTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetFiltersParamsSchema
> {
  static override readonly METADATA = GET_FILTERS_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetFiltersParamsSchema {
    return GetFiltersParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetFiltersParamsSchema>
  ): Promise<ToolResult> {
    const { fields } = validatedInput;

    try {
      this.logger.info('Получение списка сохранённых фильтров');

      const result = await this.facade.getFilters();

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        SavedFilterWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          filters: filtered,
          count: filtered.length,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении списка сохранённых фильтров', error);
    }
  }
}
