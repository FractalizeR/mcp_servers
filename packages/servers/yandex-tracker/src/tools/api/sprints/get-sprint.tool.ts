/**
 * MCP Tool для получения одного спринта в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { SprintWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetSprintParamsSchema } from './get-sprint.schema.js';

import { GET_SPRINT_TOOL_METADATA } from './get-sprint.metadata.js';

export class GetSprintTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetSprintParamsSchema
> {
  static override readonly METADATA = GET_SPRINT_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetSprintParamsSchema {
    return GetSprintParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetSprintParamsSchema>
  ): Promise<ToolResult> {
    const { sprintId, fields } = validatedInput;

    try {
      this.logger.info('Получение спринта', { sprintId });

      const sprint = await this.facade.getSprint(sprintId);

      this.logger.info('Спринт получен', { sprintId: sprint.id, name: sprint.name });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<SprintWithUnknownFields>(sprint, fields);

      return this.formatSuccess(
        {
          sprint: filtered,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении спринта ${sprintId}`, error);
    }
  }
}
