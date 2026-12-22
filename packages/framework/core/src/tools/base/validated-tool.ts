import type { ToolCallParams, ToolResult } from '@fractalizer/mcp-infrastructure';
import type { z } from 'zod';
import { BaseTool } from './base-tool.js';

type ParamsSchema = z.ZodObject<z.ZodRawShape>;
export type ToolInput<Schema extends ParamsSchema> = z.output<Schema>;

/** Одна схема задаёт и inputSchema для клиента, и проверку перед вызовом. */
export abstract class ValidatedTool<Facade, Schema extends ParamsSchema> extends BaseTool<Facade> {
  protected abstract override getParamsSchema(): Schema & z.ZodType<ToolInput<Schema>>;

  override async execute(params: ToolCallParams): Promise<ToolResult> {
    const result = this.validateParams<ToolInput<Schema>>(params, this.getParamsSchema());
    if (!result.success) return result.error;
    return this.executeValidated(result.data);
  }

  protected abstract executeValidated(input: ToolInput<Schema>): Promise<ToolResult>;
}
