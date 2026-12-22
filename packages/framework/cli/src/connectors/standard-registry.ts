import { ClaudeCodeConnector } from './claude-code/claude-code.connector.js';
import { createConnector } from './connector-factory.js';
import { ConnectorRegistry } from './registry.js';

/** Порядок регистрации определяет порядок клиентов в меню и диагностике. */
export function createStandardRegistry(projectName: string): ConnectorRegistry {
  const registry = new ConnectorRegistry();
  registry.register(createConnector('claude-desktop', projectName));
  registry.register(new ClaudeCodeConnector(projectName));
  registry.register(createConnector('gemini', projectName));
  registry.register(createConnector('qwen', projectName));
  registry.register(createConnector('codex', projectName));
  return registry;
}
