/**
 * MCP Tool для создания записи Entity API (Goal/Project/Portfolio)
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { EntityApiRecordWithUnknownFields } from '#tracker_api/entities/index.js';
import { CreateEntityParamsSchema } from './create-entity.schema.js';

import { CREATE_ENTITY_TOOL_METADATA } from './create-entity.metadata.js';
import { extractEntityApiFields } from './entity-api-fields.util.js';

export class CreateEntityTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof CreateEntityParamsSchema
> {
  static override readonly METADATA = CREATE_ENTITY_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreateEntityParamsSchema {
    return CreateEntityParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreateEntityParamsSchema>
  ): Promise<ToolResult> {
    const { entityType, extraFields, fields } = validatedInput;

    try {
      this.logger.info('Создание записи Entity API', { entityType });

      const entity = await this.facade.createEntity({
        entityType,
        extraFields,
        entityFields: extractEntityApiFields(fields),
      });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<EntityApiRecordWithUnknownFields>(entity, fields);

      this.logger.info('Запись Entity API создана', { entityType, entityId: entity.id });

      return this.formatSuccess(
        {
          entity: filtered,
          message: `Запись (${entityType}) успешно создана`,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при создании записи Entity API (${entityType})`, error);
    }
  }
}
