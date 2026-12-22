/**
 * MCP Tool для обновления сохранённого фильтра
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { SavedFilterWithUnknownFields } from '#tracker_api/entities/index.js';
import { UpdateFilterParamsSchema } from './update-filter.schema.js';

import { UPDATE_FILTER_TOOL_METADATA } from './update-filter.metadata.js';

export class UpdateFilterTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof UpdateFilterParamsSchema
> {
  static override readonly METADATA = UPDATE_FILTER_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateFilterParamsSchema {
    return UpdateFilterParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateFilterParamsSchema>
  ): Promise<ToolResult> {
    const { filterId, name, filter, query, sorts, displayFields, groupBy, fields } = validatedInput;

    try {
      this.logger.info('Обновление сохранённого фильтра', { filterId });

      const updated = await this.facade.updateFilter({
        filterId,
        name,
        filter,
        query,
        sorts,
        fields: displayFields,
        groupBy,
      });

      const { result: filteredResult, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<SavedFilterWithUnknownFields>(updated, fields);

      return this.formatSuccess(
        { filter: filteredResult },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при обновлении сохранённого фильтра ${filterId}`, error);
    }
  }
}
