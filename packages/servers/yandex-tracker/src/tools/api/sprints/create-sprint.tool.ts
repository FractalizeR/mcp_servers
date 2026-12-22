/**
 * MCP Tool для создания спринта в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { SprintWithUnknownFields } from '#tracker_api/entities/index.js';
import { CreateSprintParamsSchema } from './create-sprint.schema.js';

import { CREATE_SPRINT_TOOL_METADATA } from './create-sprint.metadata.js';

export class CreateSprintTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof CreateSprintParamsSchema
> {
  static override readonly METADATA = CREATE_SPRINT_TOOL_METADATA;

  protected override getParamsSchema(): typeof CreateSprintParamsSchema {
    return CreateSprintParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof CreateSprintParamsSchema>
  ): Promise<ToolResult> {
    const { fields, ...sprintData } = validatedInput;

    try {
      this.logger.info('Создание спринта', { name: sprintData.name, board: sprintData.board });

      const sprint = await this.facade.createSprint(sprintData);

      this.logger.info('Спринт создан', { sprintId: sprint.id, name: sprint.name });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<SprintWithUnknownFields>(sprint, fields);

      return this.formatSuccess(
        {
          sprint: filtered,
          message: `Спринт "${sprintData.name}" успешно создан`,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при создании спринта', error);
    }
  }
}
