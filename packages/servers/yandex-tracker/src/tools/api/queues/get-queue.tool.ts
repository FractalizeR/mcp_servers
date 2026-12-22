/**
 * MCP Tool для получения одной очереди в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { GetQueueParamsSchema } from './get-queue.schema.js';

import type { QueueWithUnknownFields } from '#tracker_api/entities/index.js';
import { GET_QUEUE_TOOL_METADATA } from './get-queue.metadata.js';

export class GetQueueTool extends ValidatedTool<YandexTrackerFacade, typeof GetQueueParamsSchema> {
  static override readonly METADATA = GET_QUEUE_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetQueueParamsSchema {
    return GetQueueParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetQueueParamsSchema>
  ): Promise<ToolResult> {
    const { fields, queueId, expand } = validatedInput;

    try {
      this.logger.info('Получение очереди', {
        queueId,
        expand: expand ?? 'none',
      });

      const queue = await this.facade.getQueue({ queueId, expand });

      this.logger.info('Очередь получена', {
        queueKey: queue.key,
        queueName: queue.name,
      });

      const { result: filteredQueue, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<QueueWithUnknownFields>(queue, fields);

      return this.formatSuccess(
        { queue: filteredQueue },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении очереди ${queueId}`, error);
    }
  }
}
