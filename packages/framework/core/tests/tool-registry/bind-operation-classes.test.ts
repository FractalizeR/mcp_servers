import { Container } from 'inversify';
import { expect, it, vi } from 'vitest';
import { bindOperationClasses } from '../../src/tool-registry/index.js';

class First {}
class Second {}

it('создаёт один экземпляр при первом обращении даже в transient-контейнере', () => {
  const container = new Container();
  const create = vi.fn(() => new First());
  bindOperationClasses(container, [First], create);
  expect(create).not.toHaveBeenCalled();
  const instance = container.get(First);
  expect(container.get(Symbol.for(First.name))).toBe(instance);
  expect(container.get(First)).toBe(instance);
  expect(create).toHaveBeenCalledTimes(1);
});

it.each([Second, Symbol.for(Second.name)])('не меняет контейнер при занятом ключе %s', (key) => {
  const container = new Container();
  const existing = new Second();
  container.bind(key).toConstantValue(existing);
  expect(() => bindOperationClasses(container, [First, Second], (Op) => new Op())).toThrow(
    Second.name
  );
  expect(container.get(key)).toBe(existing);
  expect(container.isBound(First)).toBe(false);
  expect(container.isBound(Symbol.for(First.name))).toBe(false);
});

it('проверяет дубли имён и конструкторы до первой привязки', () => {
  const container = new Container();
  const duplicate = class First {};
  const unnamed = class {};
  Object.defineProperty(unnamed, 'name', { value: '' });
  const bind = (invalid: unknown): void => {
    Reflect.apply(bindOperationClasses, undefined, [container, [First, invalid], vi.fn()]);
  };
  expect(() => bind(duplicate)).toThrow('First');
  expect(() => bind(unnamed)).toThrow('name');
  expect(() => bind(() => ({}))).toThrow('constructor');
  expect(() => bind(undefined)).toThrow('constructor');
  expect(container.isBound(First)).toBe(false);
  expect(container.isBound(Symbol.for(First.name))).toBe(false);
});
