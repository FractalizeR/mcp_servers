/**
 * MCP Tool для получения списка локальных полей очереди
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { QueueLocalFieldWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetQueueLocalFieldsParamsSchema } from './get-queue-local-fields.schema.js';

import { GET_QUEUE_LOCAL_FIELDS_TOOL_METADATA } from './get-queue-local-fields.metadata.js';

export class GetQueueLocalFieldsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetQueueLocalFieldsParamsSchema
> {
  static override readonly METADATA = GET_QUEUE_LOCAL_FIELDS_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetQueueLocalFieldsParamsSchema {
    return GetQueueLocalFieldsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetQueueLocalFieldsParamsSchema>
  ): Promise<ToolResult> {
    const { queueId, fields } = validatedInput;

    try {
      this.logger.info('Получение локальных полей очереди', { queueId });

      const result = await this.facade.getQueueLocalFields({ queueId });

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        QueueLocalFieldWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          localFields: filtered,
          count: filtered.length,
          queueId,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении локальных полей очереди ${queueId}`, error);
    }
  }
}
