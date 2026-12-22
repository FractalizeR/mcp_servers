/**
 * MCP Tool для получения справочника типов задач
 */

import { ValidatedTool, type ToolInput, ResponseFieldFilter } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import type { IssueTypeWithUnknownFields } from '#tracker_api/entities/index.js';
import { GetIssueTypesParamsSchema } from './get-issue-types.schema.js';

import { GET_ISSUE_TYPES_TOOL_METADATA } from './get-issue-types.metadata.js';

export class GetIssueTypesTool extends ValidatedTool<
  YandexTrackerFacade,
  typeof GetIssueTypesParamsSchema
> {
  static override readonly METADATA = GET_ISSUE_TYPES_TOOL_METADATA;

  protected override getParamsSchema(): typeof GetIssueTypesParamsSchema {
    return GetIssueTypesParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof GetIssueTypesParamsSchema>
  ): Promise<ToolResult> {
    const { fields } = validatedInput;

    try {
      this.logger.info('Получение справочника типов задач');

      const result = await this.facade.getIssueTypes();

      const { result: filtered, fieldsWithoutValue } = ResponseFieldFilter.filterWithReport<
        IssueTypeWithUnknownFields[]
      >(result.items, fields);

      return this.formatSuccess(
        {
          issueTypes: filtered,
          count: filtered.length,
        },
        ResponseFieldFilter.toWarnings(fieldsWithoutValue)
      );
    } catch (error: unknown) {
      return this.formatError('Ошибка при получении справочника типов задач', error);
    }
  }
}
