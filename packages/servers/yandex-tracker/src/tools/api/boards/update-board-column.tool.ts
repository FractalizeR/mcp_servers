/**
 * MCP Tool для обновления колонки доски
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { BoardColumn } from '#tracker_api/entities/index.js';
import type { WithUnknownFields } from '#tracker_api/entities/types.js';
import { UpdateBoardColumnParamsSchema } from './update-board-column.schema.js';

import { UPDATE_BOARD_COLUMN_TOOL_METADATA } from './update-board-column.metadata.js';

export class UpdateBoardColumnTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof UpdateBoardColumnParamsSchema
> {
  static override readonly METADATA = UPDATE_BOARD_COLUMN_TOOL_METADATA;

  protected override getParamsSchema(): typeof UpdateBoardColumnParamsSchema {
    return UpdateBoardColumnParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof UpdateBoardColumnParamsSchema>
  ): Promise<ToolResult> {
    const { boardId, columnId, fields, ...updateData } = validatedInput;

    try {
      this.logger.info('Обновление колонки доски', { boardId, columnId });

      const updated = await this.facade.updateBoardColumn({ boardId, columnId, ...updateData });

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        WithUnknownFields<BoardColumn>
      >(updated, fields);

      return this.formatSuccess(
        {
          column: filtered,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при обновлении колонки ${columnId} доски ${boardId}`, error);
    }
  }
}
