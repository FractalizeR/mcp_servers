#!/usr/bin/env node

/**
 * CLI для Yandex Tracker MCP Server.
 *
 * Использует `@fractalizer/mcp-cli` (агностичный framework) и доменный адаптер
 * `buildYtServerLaunch` для построения спецификации запуска сервера.
 */

import { program } from 'commander';
import { registerStandardCommands } from '@fractalizer/mcp-cli';
import { ytConfigPrompts } from '../prompts.js';
import { buildYtServerLaunch } from '../build-launch.js';
import { serializeYtConfig } from '../serialize-config.js';
import { deserializeYtConfig } from '../deserialize-config.js';
import { getYtDoctorChecks } from '../doctor-checks.js';
import type { YandexTrackerMCPConfig } from '../types.js';
import { PROJECT_BASE_NAME } from '../../constants.js';

registerStandardCommands<YandexTrackerMCPConfig>(program, {
  projectName: PROJECT_BASE_NAME,
  serialize: serializeYtConfig,
  deserialize: deserializeYtConfig,
  configPrompts: ytConfigPrompts,
  buildServerLaunch: buildYtServerLaunch,
  getDoctorChecks: getYtDoctorChecks,
});

program.parse();
