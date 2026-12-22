import { Command } from 'commander';
import { afterEach, expect, it, vi } from 'vitest';
import { registerStandardCommands } from '#cli/commands/register-standard-commands.js';
import { connectCommand } from '#cli/commands/connect.command.js';
import { doctorCommand } from '#cli/commands/doctor.command.js';

vi.mock('#cli/commands/connect.command.js', () => ({ connectCommand: vi.fn() }));
vi.mock('#cli/commands/doctor.command.js', () => ({ doctorCommand: vi.fn() }));

function createProgram(): Command {
  const program = new Command();
  registerStandardCommands(program, {
    projectName: 'example',
    serialize: () => ({}),
    configPrompts: [],
    buildServerLaunch: () => ({ command: 'node', args: [], env: {} }),
    getDoctorChecks: () => [],
  });
  return program;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('сохраняет порядок команд и опцию --client для подключения и отключения', () => {
  const { commands } = createProgram();
  expect(commands.map((command) => command.name())).toEqual([
    'connect',
    'disconnect',
    'status',
    'list',
    'validate',
    'doctor',
  ]);
  expect(commands.map((command) => command.options.map((option) => option.flags))).toEqual([
    ['--client <name>'],
    ['--client <name>'],
    [],
    [],
    [],
    [],
  ]);
});

it('передаёт выбранного клиента и стандартный реестр в connect', async () => {
  await createProgram().parseAsync(['connect', '--client', 'qwen'], { from: 'user' });
  const options = vi.mocked(connectCommand).mock.calls[0]?.[0];
  expect(options?.cliOptions).toEqual({ client: 'qwen' });
  expect(options?.registry.getAll().map((client) => client.getClientInfo().name)).toEqual([
    'claude-desktop',
    'claude-code',
    'gemini',
    'qwen',
    'codex',
  ]);
});

it.each([0, 1])('doctor: при fail=%i возвращает соответствующий код', async (fail) => {
  vi.mocked(doctorCommand).mockResolvedValue({
    checks: [],
    summary: { ok: 0, warn: 1, skip: 0, fail },
  });
  const exit = vi.spyOn(process, 'exit').mockImplementation(() => {
    throw new Error('exit');
  });
  await expect(createProgram().parseAsync(['doctor'], { from: 'user' })).rejects.toThrow('exit');
  expect(exit).toHaveBeenCalledWith(fail);
});
