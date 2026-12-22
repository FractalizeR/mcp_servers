/**
 * MCP Tool для очистки всех Key Results цели
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { ClearGoalKeyResultsParamsSchema } from './clear-goal-key-results.schema.js';

import { CLEAR_GOAL_KEY_RESULTS_TOOL_METADATA } from './clear-goal-key-results.metadata.js';

export class ClearGoalKeyResultsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof ClearGoalKeyResultsParamsSchema
> {
  static override readonly METADATA = CLEAR_GOAL_KEY_RESULTS_TOOL_METADATA;

  protected override getParamsSchema(): typeof ClearGoalKeyResultsParamsSchema {
    return ClearGoalKeyResultsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof ClearGoalKeyResultsParamsSchema>
  ): Promise<ToolResult> {
    const { goalId } = validatedInput;

    try {
      this.logger.info('Очистка Key Results цели', { goalId });

      await this.facade.clearGoalKeyResults({ goalId });

      return this.formatSuccess({
        success: true,
        goalId,
        message: `Key Results цели ${goalId} успешно очищены`,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при очистке Key Results цели ${goalId}`, error);
    }
  }
}
