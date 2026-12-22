import type { Command } from 'commander';
import { createStandardRegistry } from '../connectors/standard-registry.js';
import type { ConfigManagerOptions, ConnectCommandOptions, DoctorCheck } from '../types.js';
import { ConfigManager } from '../utils/config-manager.js';
import { connectCommand } from './connect.command.js';
import { disconnectCommand } from './disconnect.command.js';
import { doctorCommand } from './doctor.command.js';
import { listCommand } from './list.command.js';
import { statusCommand } from './status.command.js';
import { validateCommand } from './validate.command.js';

interface StandardCommandOptions<T extends object>
  extends
    ConfigManagerOptions<T>,
    Pick<ConnectCommandOptions<T>, 'configPrompts' | 'buildServerLaunch'> {
  getDoctorChecks: () => DoctorCheck[];
}

/** Регистрирует команды CLI; doctor завершает процесс с кодом 1 при ошибках. */
export function registerStandardCommands<T extends object>(
  program: Command,
  options: StandardCommandOptions<T>
): void {
  const registry = createStandardRegistry(options.projectName);
  const configManager = new ConfigManager(options);
  const { configPrompts, buildServerLaunch, getDoctorChecks } = options;

  program
    .command('connect')
    .description('Подключить MCP сервер к клиенту')
    .option('--client <name>', 'Название клиента')
    .action((cliOptions: { client?: string }) =>
      connectCommand({ registry, configManager, configPrompts, buildServerLaunch, cliOptions })
    );

  program
    .command('disconnect')
    .description('Отключить MCP сервер от клиента')
    .option('--client <name>', 'Название клиента')
    .action((cliOptions: { client?: string }) => disconnectCommand({ registry, cliOptions }));

  program
    .command('status')
    .description('Проверить статус подключений')
    .action(() => statusCommand({ registry }));

  program
    .command('list')
    .description('Показать список поддерживаемых клиентов')
    .action(() => listCommand({ registry }));

  program
    .command('validate')
    .description('Проверить валидность конфигураций MCP клиентов')
    .action(() => validateCommand({ registry }));

  program
    .command('doctor')
    .description('Диагностика MCP подключений (выявление сломанных конфигов)')
    .action(async () => {
      const report = await doctorCommand({ registry, extraChecks: getDoctorChecks() });
      process.exit(report.summary.fail > 0 ? 1 : 0);
    });
}
