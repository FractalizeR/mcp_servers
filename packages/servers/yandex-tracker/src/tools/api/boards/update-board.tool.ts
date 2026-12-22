/**
 * MCP Tool для обновления доски в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { BoardWithUnknownFields } from '#tracker_api/entities/index.js';
import { UpdateBoardParamsSchema } from './update-board.schema.js';

import { UPDATE_BOARD_TOOL_METADATA } from './update-board.metadata.js';

export class UpdateBoardTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof UpdateBoardParamsSchema
> {
  static override readonly METADATA = UPDATE_BOARD_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateBoardParamsSchema {
    return UpdateBoardParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateBoardParamsSchema>
  ): Promise<ToolResult> {
    const { boardId, fields, ...updateData } = validatedInput;

    try {
      this.logger.info('Обновление доски', { boardId });

      const board = await this.facade.updateBoard(boardId, updateData);

      this.logger.info('Доска обновлена', { boardId: board.id });

      const { result: filtered, fieldsWithoutValue } =
        ResponseFieldFilter.filterWithReport<BoardWithUnknownFields>(board, fields);

      return this.formatSuccess(
        {
          board: filtered,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при обновлении доски ${boardId}`, error);
    }
  }
}
