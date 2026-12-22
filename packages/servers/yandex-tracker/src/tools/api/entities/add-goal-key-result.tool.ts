/**
 * MCP Tool для добавления Key Result к цели
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { AddGoalKeyResultParamsSchema } from './add-goal-key-result.schema.js';

import { ADD_GOAL_KEY_RESULT_TOOL_METADATA } from './add-goal-key-result.metadata.js';

export class AddGoalKeyResultTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof AddGoalKeyResultParamsSchema
> {
  static override readonly METADATA = ADD_GOAL_KEY_RESULT_TOOL_METADATA;

  protected override getParamsSchema(): typeof AddGoalKeyResultParamsSchema {
    return AddGoalKeyResultParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof AddGoalKeyResultParamsSchema>
  ): Promise<ToolResult> {
    const { goalId, item } = validatedInput;

    try {
      this.logger.info('Добавление Key Result к цели', { goalId, type: item.type });

      const keyResults = await this.facade.addGoalKeyResult({ goalId, item });

      return this.formatSuccess({
        goalId,
        keyResults,
        count: keyResults.length,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при добавлении Key Result к цели ${goalId}`, error);
    }
  }
}
