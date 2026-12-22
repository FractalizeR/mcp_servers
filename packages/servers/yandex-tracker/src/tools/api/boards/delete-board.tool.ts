/**
 * MCP Tool для удаления доски в Яндекс.Трекере
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { DeleteBoardParamsSchema } from './delete-board.schema.js';

import { DELETE_BOARD_TOOL_METADATA } from './delete-board.metadata.js';

export class DeleteBoardTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof DeleteBoardParamsSchema
> {
  static override readonly METADATA = DELETE_BOARD_TOOL_METADATA;

  protected override getParamsSchema(): typeof DeleteBoardParamsSchema {
    return DeleteBoardParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof DeleteBoardParamsSchema>
  ): Promise<ToolResult> {
    const { boardId } = validatedInput;

    try {
      this.logger.info('Удаление доски', { boardId });

      await this.facade.deleteBoard(boardId);

      this.logger.info('Доска удалена', { boardId });

      return this.formatSuccess({
        success: true,
        boardId,
        message: `Доска ${boardId} успешно удалена`,
      });
    } catch (error: unknown) {
      return this.formatError(`Ошибка при удалении доски ${boardId}`, error);
    }
  }
}
