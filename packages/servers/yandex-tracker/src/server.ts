#!/usr/bin/env node
import 'reflect-metadata';
import { ConfigValidationError } from './config/config-validation.error.js';
import { runStdioServer } from '@fractalizer/mcp-core';
import type { McpServerAdapterOptions } from '@fractalizer/mcp-core';
import type { Logger } from '@fractalizer/mcp-infrastructure';
import { loadConfig, type ServerConfig } from '#config';
import { createContainer, TYPES } from '#composition-root/index.js';
import { MCP_SERVER_NAME, MCP_SERVER_DISPLAY_NAME } from './constants.js';

void runStdioServer('Яндекс.Трекер', new URL('../package.json', import.meta.url), async () => {
  let config: ServerConfig;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigValidationError) console.error(error.message);
    throw error;
  }
  const container = await createContainer(config);
  const logger = container.get<Logger>(TYPES.Logger);
  return {
    logger,
    options(): Omit<McpServerAdapterOptions, 'version' | 'logger'> {
      logger.debug('Конфигурация загружена', {
        apiBase: URL.parse(config.apiBase)?.origin,
        logLevel: config.logLevel,
        requestTimeout: config.requestTimeout,
        logsDir: config.logsDir,
        prettyLogs: config.prettyLogs,
      });
      return {
        serverName: MCP_SERVER_NAME,
        serverDisplayName: MCP_SERVER_DISPLAY_NAME,
        toolRegistry: container.get(TYPES.ToolRegistry),
        resourceRegistry: container.get(TYPES.ResourceRegistry),
        promptRegistry: container.get(TYPES.PromptRegistry),
      };
    },
  };
});
