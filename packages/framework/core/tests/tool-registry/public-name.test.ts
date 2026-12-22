import { Container } from 'inversify';
import { expect, it, vi } from 'vitest';
import { Logger, type ToolResult } from '@fractalizer/mcp-infrastructure';
import { BaseTool, type ToolDefinition } from '../../src/tools/base/index.js';
import { ToolRegistry } from '../../src/tool-registry/index.js';

class First extends BaseTool<object> {
  override getDefinition(): ToolDefinition {
    return {
      name: 'shared',
      description: 'Test',
      inputSchema: { type: 'object', properties: {}, required: [] },
    };
  }

  override async execute(): Promise<ToolResult> {
    return { content: [] };
  }
}

class Second extends First {}

it('после конфликта публичных имён собирает весь реестр заново', () => {
  const logger = new Logger({ level: 'error' });
  const container = new Container();
  const first = vi.fn(() => new First({}, logger));
  const second = new Second({}, logger);
  container.bind(Symbol.for(First.name)).toDynamicValue(first);
  container.bind(Symbol.for(Second.name)).toConstantValue(second);
  const registry = new ToolRegistry(container, logger, [First, Second]);
  expect(() => registry.getAllTools()).toThrow('shared');
  vi.spyOn(second, 'getDefinition').mockReturnValue({ ...second.getDefinition(), name: 'fixed' });
  expect(registry.getTool('fixed')).toBe(second);
  expect(first).toHaveBeenCalledTimes(2);
});

it('дополнительная регистрация не может заменить доступный инструмент', () => {
  const logger = new Logger({ level: 'error' });
  const container = new Container();
  const first = new First({}, logger);
  container.bind(Symbol.for(First.name)).toConstantValue(first);
  container.bind(Symbol.for(Second.name)).toConstantValue(new Second({}, logger));
  const registry = new ToolRegistry(container, logger, [First]);
  expect(() => registry.registerToolFromContainer(Second.name)).toThrow('shared');
  expect(registry.getTool('shared')).toBe(first);
});
