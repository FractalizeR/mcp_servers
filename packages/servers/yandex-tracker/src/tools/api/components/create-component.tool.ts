/**
 * MCP Tool для создания компонента в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { ComponentWithUnknownFields } from '#tracker_api/entities/index.js';
import { CreateComponentParamsSchema } from './create-component.schema.js';

import { CREATE_COMPONENT_TOOL_METADATA } from './create-component.metadata.js';

/**
 * Инструмент для создания компонента
 */
export class CreateComponentTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof CreateComponentParamsSchema
> {
  static override readonly METADATA = CREATE_COMPONENT_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreateComponentParamsSchema {
    return CreateComponentParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreateComponentParamsSchema>
  ): Promise<ToolResult> {
    const { queueId, name, description, lead, assignAuto, fields } = validatedInput;

    try {
      this.logger.info('Создание компонента', {
        queueId,
        name,
        hasDescription: !!description,
        hasLead: !!lead,
        assignAuto: assignAuto ?? false,
      });

      const component: ComponentWithUnknownFields = await this.facade.createComponent({
        queueId,
        name,
        description,
        lead,
        assignAuto,
      });

      // Фильтрация полей ответа
      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<ComponentWithUnknownFields>(component, fields);

      this.logger.info('Компонент создан', {
        componentId: component.id,
        name: component.name,
      });

      return this.formatSuccess(
        {
          component: filtered,
          message: `Компонент "${name}" успешно создан`,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при создании компонента', error);
    }
  }
}
