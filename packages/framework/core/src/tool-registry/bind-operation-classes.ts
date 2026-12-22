import type { Container, Newable } from 'inversify';

function operationKey(operation: Newable<object>): symbol {
  try {
    Reflect.construct(Object, [], operation);
  } catch {
    throw new Error(
      `[DI Validation Error] Operation must be a constructor function. Received: ${typeof operation}`
    );
  }
  if (!operation.name) {
    throw new Error(
      '[DI Validation Error] Operation class must have a name. ' +
        'Ensure the class is properly defined and not minified.'
    );
  }
  return Symbol.for(operation.name);
}

/** Проверяем весь список до первой привязки. Класс ссылается на единственную фабрику. */
export function bindOperationClasses<T extends Newable<object>>(
  container: Container,
  classes: readonly T[],
  create: (operation: T) => object
): void {
  const keys = new Set<symbol>();
  const bindings = Array.from(classes, (operation) => {
    const key = operationKey(operation);
    if (keys.has(key) || container.isBound(key) || container.isBound(operation)) {
      throw new Error(`[DI Validation Error] Duplicate operation binding: ${operation.name}`);
    }
    keys.add(key);
    return { key, operation };
  });

  for (const { key, operation } of bindings) {
    container
      .bind(key)
      .toDynamicValue(() => create(operation))
      .inSingletonScope();
    container.bind<object>(operation).toService(key);
  }
}
