import type { BaseTool } from '../tools/base/index.js';
import type { ToolConstructor } from './types.js';

export function toolKey(tool: ToolConstructor): symbol {
  try {
    // Проверяем newTarget без вызова конструктора инструмента.
    Reflect.construct(Object, [], tool);
  } catch {
    throw new Error(
      `[DI Validation Error] Tool must be a constructor function. Received: ${typeof tool}`
    );
  }
  if (!tool.name) {
    throw new Error('[DI Validation Error] Tool class must have a name.');
  }
  return Symbol.for(tool.name);
}

/**
 * Проверяет весь список до первой привязки. Если сам bind завершился ошибкой,
 * владелец контейнера должен отбросить незавершённую композицию.
 */
export function bindToolClasses<T extends ToolConstructor>(
  classes: readonly T[],
  bind: (key: symbol, factory: () => BaseTool) => void,
  create: (tool: T) => BaseTool
): void {
  const bindings = Array.from(classes, (tool) => ({ key: toolKey(tool), tool }));
  for (const { key, tool } of bindings) {
    bind(key, () => create(tool));
  }
}
