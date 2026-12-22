/**
 * MCP Tool для обновления записи Entity API (Goal/Project/Portfolio)
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { EntityApiRecordWithUnknownFields } from '#tracker_api/entities/index.js';
import { UpdateEntityParamsSchema } from './update-entity.schema.js';

import { UPDATE_ENTITY_TOOL_METADATA } from './update-entity.metadata.js';
import { extractEntityApiFields } from './entity-api-fields.util.js';

export class UpdateEntityTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof UpdateEntityParamsSchema
> {
  static override readonly METADATA = UPDATE_ENTITY_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateEntityParamsSchema {
    return UpdateEntityParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateEntityParamsSchema>
  ): Promise<ToolResult> {
    const { entityType, entityId, fields, ...updateData } = validatedInput;

    try {
      this.logger.info('Обновление записи Entity API', { entityType, entityId });

      const entity = await this.facade.updateEntity({
        entityType,
        entityId,
        ...updateData,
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
        `Ошибка при обновлении записи Entity API ${entityType}/${entityId}`,
        error
      );
    }
  }
}
