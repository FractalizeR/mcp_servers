import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Container } from 'inversify';
import { Logger } from '@fractalizer/mcp-infrastructure';
import { ToolRegistry } from '../../src/tool-registry/index.js';
import { runStdioServer } from '../../src/mcp-server-adapter/run-stdio-server.js';
import { createMcpServerAdapter } from '../../src/mcp-server-adapter/create-mcp-server-adapter.js';

vi.mock('../../src/mcp-server-adapter/create-mcp-server-adapter.js', () => ({
  createMcpServerAdapter: vi.fn(),
}));

const manifest = new URL('../../package.json', import.meta.url);

function fixture() {
  const logger = new Logger({ level: 'error' });
  const info = vi.spyOn(logger, 'info').mockImplementation(() => {});
  const error = vi.spyOn(logger, 'error').mockImplementation(() => {});
  const toolRegistry = new ToolRegistry(new Container(), logger, []);
  const options = vi.fn(() => ({ serverName: 'local', toolRegistry }));
  const start = vi.fn(async () => {});
  vi.mocked(createMcpServerAdapter).mockReturnValue({ start });
  return { logger, info, error, options, start, toolRegistry };
}

describe('runStdioServer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('передаёт версию потребителя, его реестр и логгер без обязательных ресурсов', async ({
    onTestFinished,
  }) => {
    const server = fixture();
    const dir = mkdtempSync(join(tmpdir(), 'local server-'));
    onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
    const url = pathToFileURL(join(dir, 'package.json'));
    writeFileSync(url, JSON.stringify({ version: '1.2.3-local' }));
    await runStdioServer('Локальный', url, async () => server);
    expect(createMcpServerAdapter).toHaveBeenCalledWith({
      serverName: 'local',
      version: '1.2.3-local',
      logger: server.logger,
      toolRegistry: server.toolRegistry,
    });
    expect(server.info).toHaveBeenCalledBefore(server.options);
    expect(server.start).toHaveBeenCalledOnce();
    expect(server.info).toHaveBeenLastCalledWith('Ожидание запросов от MCP клиента...');
  });

  it('допускает автономный запуск без манифеста', async () => {
    await runStdioServer('Локальный', new URL('missing.json', manifest), async () => fixture());
    expect(createMcpServerAdapter).toHaveBeenCalledWith(
      expect.objectContaining({ version: '0.0.0' })
    );
  });

  it.each(['prepare', 'options', 'start'])(
    'завершает процесс при ошибке %s без раскрытия деталей',
    async (step) => {
      const server = fixture();
      const stderr = vi.spyOn(console, 'error').mockImplementation(() => {});
      const exit = vi.spyOn(process, 'exit').mockImplementation(() => {
        throw new Error('exit');
      });
      const fail = (): never => {
        throw new Error('private-marker');
      };
      if (step === 'options') server.options.mockImplementation(fail);
      if (step === 'start') server.start.mockImplementation(fail);
      await expect(
        runStdioServer('Локальный', manifest, async () => (step === 'prepare' ? fail() : server))
      ).rejects.toThrow('exit');
      expect(exit).toHaveBeenCalledWith(1);
      expect(stderr).toHaveBeenCalledTimes(step === 'prepare' ? 1 : 0);
      expect(server.error).toHaveBeenCalledTimes(step === 'prepare' ? 0 : 1);
      const messages = [...stderr.mock.calls, ...server.error.mock.calls];
      expect(messages).toEqual([[expect.stringContaining('Локальный')]]);
      expect(JSON.stringify(messages)).not.toContain('private-marker');
    }
  );
});
