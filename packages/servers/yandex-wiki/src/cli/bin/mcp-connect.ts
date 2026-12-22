#!/usr/bin/env node

/**
 * CLI для Yandex Wiki MCP Server.
 *
 * Использует `@fractalizer/mcp-cli` (агностичный framework) и доменный адаптер
 * `buildYwServerLaunch` для построения спецификации запуска сервера.
 */

import { program } from 'commander';
import { registerStandardCommands } from '@fractalizer/mcp-cli';
import { ywConfigPrompts } from '../prompts.js';
import { buildYwServerLaunch } from '../build-launch.js';
import { serializeYwConfig } from '../serialize-config.js';
import { deserializeYwConfig } from '../deserialize-config.js';
import { getYwDoctorChecks } from '../doctor-checks.js';
import type { YandexWikiMCPConfig } from '../types.js';
import { PROJECT_BASE_NAME } from '../../constants.js';

registerStandardCommands<YandexWikiMCPConfig>(program, {
  projectName: PROJECT_BASE_NAME,
  serialize: serializeYwConfig,
  deserialize: deserializeYwConfig,
  configPrompts: ywConfigPrompts,
  buildServerLaunch: buildYwServerLaunch,
  getDoctorChecks: getYwDoctorChecks,
});

program.parse();
