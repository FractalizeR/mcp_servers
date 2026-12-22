import { Logger } from '@fractalizer/mcp-infrastructure';
import type { ToolResult } from '@fractalizer/mcp-infrastructure';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ValidatedTool, type ToolInput } from '../../../src/tools/base/validated-tool.js';

const schema = z.object({
  id: z.string().transform((value) => value.length),
  limit: z.number().default(5),
});

class ExampleTool extends ValidatedTool<void, typeof schema> {
  protected override getParamsSchema(): typeof schema {
    return schema;
  }

  override executeValidated(input: ToolInput<typeof schema>): Promise<ToolResult> {
    const total: number = input.id + input.limit;
    return Promise.resolve(this.formatSuccess({ total }));
  }
}

it('передаёт обработчику преобразованный результат схемы только при успехе', async () => {
  const tool = new ExampleTool(undefined, new Logger({ level: 'silent' }));
  const handler = vi.spyOn(tool, 'executeValidated');
  expect((await tool.execute({})).isError).toBe(true);
  expect(handler).not.toHaveBeenCalled();
  await tool.execute({ id: 'abc' });
  expect(handler).toHaveBeenCalledExactlyOnceWith({ id: 3, limit: 5 });
});
