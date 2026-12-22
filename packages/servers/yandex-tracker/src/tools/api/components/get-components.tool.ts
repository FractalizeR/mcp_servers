/**
 * MCP Tool для получения списка компонентов очереди в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { ComponentWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetComponentsParamsSchema } from './get-components.schema.js';

import { GET_COMPONENTS_TOOL_METADATA } from './get-components.metadata.js';

/**
 * Инструмент для получения списка компонентов очереди
 */
export class GetComponentsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetComponentsParamsSchema
> {
  static override readonly METADATA = GET_COMPONENTS_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetComponentsParamsSchema {
    return GetComponentsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetComponentsParamsSchema>
  ): Promise<ToolResult> {
    const { queueId, fields } = validatedInput;

    try {
      this.logger.info('Получение списка компонентов очереди', {
        queueId,
      });

      // Эндпоинт компонентов не пагинируется — возвращает все компоненты
      // очереди за один ответ.
      const result = await this.facade.getComponents({ queueId });

      // Фильтрация полей для каждого компонента
      const { result: filteredComponents, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<ComponentWithUnknownFields[]>(result.items, fields);

      this.logger.info('Список компонентов получен', {
        count: result.items.length,
        queueId,
      });

      return this.formatSuccess(
        {
          components: filteredComponents,
          count: filteredComponents.length,
          queueId,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении списка компонентов', error);
    }
  }
}
