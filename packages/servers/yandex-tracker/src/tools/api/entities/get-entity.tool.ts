/**
 * MCP Tool для получения одной записи Entity API (Goal/Project/Portfolio)
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { EntityApiRecordWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetEntityParamsSchema } from './get-entity.schema.js';
import { extractEntityApiFields } from './entity-api-fields.util.js';

import { GET_ENTITY_TOOL_METADATA } from './get-entity.metadata.js';

export class GetEntityTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetEntityParamsSchema
> {
  static override readonly METADATA = GET_ENTITY_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetEntityParamsSchema {
    return GetEntityParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetEntityParamsSchema>
  ): Promise<ToolResult> {
    const { entityType, entityId, fields } = validatedInput;

    try {
      this.logger.info('Получение записи Entity API', { entityType, entityId });

      const entity = await this.facade.getEntity({
        entityType,
        entityId,
        entityFields: extractEntityApiFields(fields),
      });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<EntityApiRecordWithUnknownFields>(entity, fields);

      return this.formatSuccess(
        {
          entity: filtered,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(
        `Ошибка при получении записи Entity API ${entityType}/${entityId}`,
        error
      );
    }
  }
}
