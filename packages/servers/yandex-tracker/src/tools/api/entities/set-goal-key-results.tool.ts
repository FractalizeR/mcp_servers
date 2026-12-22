/**
 * MCP Tool для полной замены списка Key Results цели
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { SetGoalKeyResultsParamsSchema } from './set-goal-key-results.schema.js';

import { SET_GOAL_KEY_RESULTS_TOOL_METADATA } from './set-goal-key-results.metadata.js';

export class SetGoalKeyResultsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof SetGoalKeyResultsParamsSchema
> {
  static override readonly METADATA = SET_GOAL_KEY_RESULTS_TOOL_METADATA;

  protected override getParamsSchema(): typeof SetGoalKeyResultsParamsSchema {
    return SetGoalKeyResultsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof SetGoalKeyResultsParamsSchema>
  ): Promise<ToolResult> {
    const { goalId, items } = validatedInput;

    try {
      this.logger.info('Замена списка Key Results цели', { goalId, count: items.length });

      const keyResults = await this.facade.setGoalKeyResults({ goalId, items });

      return this.formatSuccess({
        goalId,
        keyResults,
        count: keyResults.length,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при замене Key Results цели ${goalId}`, error);
    }
  }
}
