/**
 * MCP Tool для получения URL задач в веб-интерфейсе Трекера
 *
 * Helper Tool (утилита):
 * - НЕ делает запросов к API
 * - Формирует URL по ключам задач
 * - Мгновенное выполнение
 * - Batch-режим: обработка нескольких задач одновременно
 */

import { ValidatedTool, type ToolInput } from '@fractalizer/mcp-core';
import type { YandexTrackerFacade } from '#tracker_api/facade/index.js';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { IssueUrlParamsSchema } from '#tools/helpers/issue-url/issue-url.schema.js';

import { ISSUE_URL_TOOL_METADATA } from './issue-url.metadata.js';

/**
 * Инструмент для получения URL задач
 *
 * Ответственность (SRP):
 * - Валидация ключей задач
 * - Формирование URL для веб-интерфейса
 * - Форматирование результата
 *
 * ВАЖНО: НЕ делает запросов к API (работает локально)
 */
export class IssueUrlTool extends ValidatedTool<YandexTrackerFacade, typeof IssueUrlParamsSchema> {
  /**
   * Статические метаданные для compile-time индексации
   */
  static override readonly METADATA = ISSUE_URL_TOOL_METADATA;

  private readonly TRACKER_BASE_URL = 'https://tracker.yandex.ru';

  protected override getParamsSchema(): typeof IssueUrlParamsSchema {
    return IssueUrlParamsSchema;
  }

  protected override executeValidated(
    validatedInput: ToolInput<typeof IssueUrlParamsSchema>
  ): Promise<ToolResult> {
    const { issueIds } = validatedInput;

    // 2. Формирование URL для каждой задачи (без API запросов)
    const results = issueIds.map((issueId: string) => ({
      issueId,
      url: `${this.TRACKER_BASE_URL}/${issueId}`,
      description: `Открыть задачу ${issueId} в браузере`,
    }));

    this.logger.info(`URL сформированы для ${issueIds.length} задач: ${issueIds.join(', ')}`);

    // 3. Возврат результата
    return Promise.resolve(
      this.formatSuccess({
        count: results.length,
        urls: results,
      })
    );
  }
}
