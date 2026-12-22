/**
 * MCP Tool для получения списка колонок доски
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { BoardColumn } from '#tracker_api/entities/index.js';
import type { WithUnknownFields } from '#tracker_api/entities/types.js';
import { GetBoardColumnsParamsSchema } from './get-board-columns.schema.js';

import { GET_BOARD_COLUMNS_TOOL_METADATA } from './get-board-columns.metadata.js';

export class GetBoardColumnsTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetBoardColumnsParamsSchema
> {
  static override readonly METADATA = GET_BOARD_COLUMNS_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetBoardColumnsParamsSchema {
    return GetBoardColumnsParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetBoardColumnsParamsSchema>
  ): Promise<ToolResult> {
    const { boardId, fields } = validatedInput;

    try {
      this.logger.info('Получение колонок доски', { boardId });

      const result = await this.facade.getBoardColumns({ boardId });

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        WithUnknownFields<BoardColumn>[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          columns: filtered,
          count: filtered.length,
          boardId,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError(`Ошибка при получении колонок доски ${boardId}`, error);
    }
  }
}
