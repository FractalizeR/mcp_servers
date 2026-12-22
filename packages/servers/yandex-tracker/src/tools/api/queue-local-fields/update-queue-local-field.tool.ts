/**
 * MCP Tool для обновления локального поля очереди
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { QueueLocalFieldWithUnknownFields } from '#tracker_api/entities/index.js';
import { UpdateQueueLocalFieldParamsSchema } from './update-queue-local-field.schema.js';

import { UPDATE_QUEUE_LOCAL_FIELD_TOOL_METADATA } from './update-queue-local-field.metadata.js';

export class UpdateQueueLocalFieldTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof UpdateQueueLocalFieldParamsSchema
> {
  static override readonly METADATA = UPDATE_QUEUE_LOCAL_FIELD_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateQueueLocalFieldParamsSchema {
    return UpdateQueueLocalFieldParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateQueueLocalFieldParamsSchema>
  ): Promise<ToolResult> {
    const { queueId, key, fields, ...updateData } = validatedInput;

    try {
      this.logger.info('Обновление локального поля очереди', { queueId, key });

      const updated = await this.facade.updateQueueLocalField({ queueId, key, ...updateData });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<QueueLocalFieldWithUnknownFields>(updated, fields);

      return this.formatSuccess(
        { localField: filtered },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(
        `Ошибка при обновлении локального поля ${key} очереди ${queueId}`,
        error
      );
    }
  }
}
