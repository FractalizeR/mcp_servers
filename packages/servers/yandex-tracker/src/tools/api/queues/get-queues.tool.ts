/**
 * MCP Tool для получения списка очередей в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { GetQueuesParamsSchema } from './get-queues.schema.js';

import type { QueueWithUnknownFields } from '#tracker_api/entities/index.js';
import { GET_QUEUES_TOOL_METADATA } from './get-queues.metadata.js';

/**
 * Инструмент для получения списка очередей
 */
export class GetQueuesTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetQueuesParamsSchema
> {
  static override readonly METADATA = GET_QUEUES_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetQueuesParamsSchema {
    return GetQueuesParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetQueuesParamsSchema>
  ): Promise<ToolResult> {
    const { fields, perPage, cursor, expand, fetchAll, maxItems } = validatedInput;

    try {
      this.logger.info('Получение списка очередей', {
        expand: expand ?? 'none',
      });

      const result = await this.facade.getQueues({ perPage, cursor, expand, fetchAll, maxItems });

      this.logger.info('Список очередей получен', {
        count: result.items.length,
      });

      const { result: filteredQueues, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        QueueWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          queues: filteredQueues,
          count: filteredQueues.length,
          pagination: result.pagination,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении списка очередей', error);
    }
  }
}
