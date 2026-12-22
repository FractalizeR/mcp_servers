/**
 * MCP Tool для получения списка пользователей организации
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { UserWithUnknownFields } from '#tracker_api/entities/index.js';
import { FindUsersParamsSchema } from './find-users.schema.js';

import { FIND_USERS_TOOL_METADATA } from './find-users.metadata.js';

export class FindUsersTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof FindUsersParamsSchema
> {
  static override readonly METADATA = FIND_USERS_TOOL_METADATA;

  protected override getParamsSchema(): typeof FindUsersParamsSchema {
    return FindUsersParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof FindUsersParamsSchema>
  ): Promise<ToolResult> {
    const { fields, perPage, cursor, fetchAll, maxItems } = validatedInput;

    try {
      this.logger.info('Получение списка пользователей организации');

      const result = await this.facade.findUsers({ perPage, cursor, fetchAll, maxItems });

      const { result: filteredUsers, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        UserWithUnknownFields[]
      >(result.items, fields);

      this.logger.info('Список пользователей получен', { count: filteredUsers.length });

      return this.formatSuccess(
        {
          users: filteredUsers,
          count: filteredUsers.length,
          pagination: result.pagination,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении списка пользователей', error);
    }
  }
}
