import { ValidatedTool, type ToolInput, ResultLogger } from '@fractalizer/mcp-core';
import type { YandexWikiFacade } from '#wiki_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { DeleteCommentParamsSchema } from './delete-comment.schema.js';
import { DELETE_COMMENT_TOOL_METADATA } from './delete-comment.metadata.js';

export class DeleteCommentTool extends ValidatedTool<
  YandexWikiFacade,
  typeof DeleteCommentParamsSchema
> {
  static override readonly METADATA = DELETE_COMMENT_TOOL_METADATA;

  protected override getParamsSchema(): typeof DeleteCommentParamsSchema {
    return DeleteCommentParamsSchema;
  }

  protected override async executeValidated(
    validatedInput: ToolInput<typeof DeleteCommentParamsSchema>
  ): Promise<ToolResult> {
    const { idx, comment_id } = validatedInput;

    try {
      ResultLogger.logOperationStart(this.logger, 'Удаление комментария', 1);

      const result = await this.facade.deleteComment(idx, comment_id);

      return this.formatSuccess({
        idx,
        comment_id,
        comments_count: result.comments_count,
      });
    } catch (error: unknown) {
      return this.formatError(
        `Ошибка при удалении комментария ${comment_id} на странице: ${idx}`,
        error
      );
    }
  }
}
