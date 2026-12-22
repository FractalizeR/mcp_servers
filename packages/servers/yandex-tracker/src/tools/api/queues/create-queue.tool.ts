/**
 * MCP Tool для создания очереди в Яндекс.Трекере
 *
 * ВАЖНО: Создание очередей - администраторская операция!
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { CreateQueueParamsSchema } from './create-queue.schema.js';

import type { CreateQueueDto } from '#tracker_api/dto/index.js';
import type { QueueWithUnknownFields } from '#tracker_api/entities/index.js';
import { CREATE_QUEUE_TOOL_METADATA } from './create-queue.metadata.js';

export class CreateQueueTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof CreateQueueParamsSchema
> {
  static override readonly METADATA = CREATE_QUEUE_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreateQueueParamsSchema {
    return CreateQueueParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreateQueueParamsSchema>
  ): Promise<ToolResult> {
    const { fields, key, name, lead, defaultType, defaultPriority, issueTypesConfig, description } =
      validatedInput;

    try {
      this.logger.info('Создание новой очереди', {
        key,
        name,
        lead,
      });

      const queueData: CreateQueueDto = {
        key,
        name,
        lead,
        defaultType,
        defaultPriority,
        issueTypesConfig,
        ...(description && { description }),
      };

      const createdQueue = await this.facade.createQueue(queueData);

      this.logger.info('Очередь успешно создана', {
        queueKey: createdQueue.key,
        queueName: createdQueue.name,
      });

      const { result: filteredQueue, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<QueueWithUnknownFields>(createdQueue, fields);

      return this.formatSuccess(
        {
          queueKey: createdQueue.key,
          queue: filteredQueue,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при создании очереди ${key}`, error);
    }
  }
}
