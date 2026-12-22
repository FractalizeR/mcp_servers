/**
 * MCP Tool для поиска/списка записей Entity API (Goal/Project/Portfolio)
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { EntityApiRecordWithUnknownFields } from '#tracker_api/entities/index.js';
import { FindEntitiesParamsSchema } from './find-entities.schema.js';
import { extractEntityApiFields } from './entity-api-fields.util.js';

import { FIND_ENTITIES_TOOL_METADATA } from './find-entities.metadata.js';

export class FindEntitiesTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof FindEntitiesParamsSchema
> {
  static override readonly METADATA = FIND_ENTITIES_TOOL_METADATA;

  protected override getParamsSchema(): typeof FindEntitiesParamsSchema {
    return FindEntitiesParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof FindEntitiesParamsSchema>
  ): Promise<ToolResult> {
    const { entityType, fields, ...searchParams } = validatedInput;

    try {
      this.logger.info('Поиск записей Entity API', { entityType });

      const result = await this.facade.findEntities({
        entityType,
        ...searchParams,
        entityFields: extractEntityApiFields(fields),
      });

      const { result: filteredEntities, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        EntityApiRecordWithUnknownFields[]
      >(result.items, fields);

      this.logger.info('Записи Entity API найдены', {
        entityType,
        count: filteredEntities.length,
      });

      return this.formatSuccess(
        {
          entities: filteredEntities,
          count: filteredEntities.length,
          entityType,
          pagination: result.pagination,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при поиске записей Entity API (${entityType})`, error);
    }
  }
}
