/**
 * MCP Tool для создания сохранённого фильтра
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { SavedFilterWithUnknownFields } from '#tracker_api/entities/index.js';
import { CreateFilterParamsSchema } from './create-filter.schema.js';

import { CREATE_FILTER_TOOL_METADATA } from './create-filter.metadata.js';

export class CreateFilterTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof CreateFilterParamsSchema
> {
  static override readonly METADATA = CREATE_FILTER_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreateFilterParamsSchema {
    return CreateFilterParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreateFilterParamsSchema>
  ): Promise<ToolResult> {
    const { name, filter, query, sorts, displayFields, groupBy, fields } = validatedInput;

    try {
      this.logger.info('Создание сохранённого фильтра', { name });

      const created = await this.facade.createFilter({
        name,
        filter,
        query,
        sorts,
        fields: displayFields,
        groupBy,
      });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<SavedFilterWithUnknownFields>(created, fields);

      return this.formatSuccess(
        {
          filter: filtered,
          message: `Фильтр "${name}" успешно создан`,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при создании сохранённого фильтра', error);
    }
  }
}
