import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ENV_VAR_NAMES, loadConfig } from '#config';

vi.mock('node:os', () => ({ homedir: () => resolve('wiki-home') }));

function configureWiki(): void {
  beforeEach(() => {
    for (const name of [
      ...Object.values(ENV_VAR_NAMES),
      'XDG_CACHE_HOME',
      'TOOL_DISCOVERY_MODE',
      'ESSENTIAL_TOOLS',
    ]) {
      vi.stubEnv(name, undefined);
    }
    vi.stubEnv('YANDEX_WIKI_TOKEN', '  test-token  ');
    vi.stubEnv('YANDEX_ORG_ID', '  test-org  ');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
}

describe('Wiki loadConfig', () => {
  configureWiki();

  it.each([undefined, '   '])('rejects token %s even with a valid organization', (token) => {
    vi.stubEnv('YANDEX_WIKI_TOKEN', token);
    expect(loadConfig).toThrow(/YANDEX_WIKI_TOKEN/);
  });

  it.each([undefined, '   '])('rejects missing organization IDs (%s)', (empty) => {
    vi.stubEnv('YANDEX_ORG_ID', empty);
    vi.stubEnv('YANDEX_CLOUD_ORG_ID', empty);
    expect(loadConfig).toThrow(/Необходимо указать ID организации/);
  });

  it('rejects two competing organization IDs', () => {
    vi.stubEnv('YANDEX_CLOUD_ORG_ID', 'cloud-org');
    expect(loadConfig).toThrow(/YANDEX_ORG_ID и YANDEX_CLOUD_ORG_ID одновременно/);
  });

  it('uses only the nonblank cloud ID and trims credentials', () => {
    vi.stubEnv('YANDEX_ORG_ID', ' ');
    vi.stubEnv('YANDEX_CLOUD_ORG_ID', '  cloud-org  ');
    const config = loadConfig();
    expect(config).toMatchObject({ cloudOrgId: 'cloud-org', token: 'test-token' });
    expect(config).not.toHaveProperty('orgId');
  });

  it('loads the business organization with default limits and logging', () => {
    const config = loadConfig();
    expect(config).not.toHaveProperty('cloudOrgId');
    expect(config).toMatchObject({
      orgId: 'test-org',
      requestTimeout: 30000,
      maxBatchSize: 50,
      maxConcurrentRequests: 10,
      retryAttempts: 3,
      retryMinDelay: 1000,
      retryMaxDelay: 10000,
      logsDir: resolve('wiki-home', '.cache', 'mcp-server-yandex-wiki', 'logs'),
      logLevel: 'info',
      prettyLogs: false,
      logMaxSize: 51200,
      logMaxFiles: 20,
    });
  });

  it.each([
    ['REQUEST_TIMEOUT', 'requestTimeout', 5000, 120000, 30000],
    ['MAX_BATCH_SIZE', 'maxBatchSize', 1, 100, 50],
    ['MAX_CONCURRENT_REQUESTS', 'maxConcurrentRequests', 1, 50, 10],
    ['YANDEX_WIKI_RETRY_ATTEMPTS', 'retryAttempts', 0, 10, 3],
    ['YANDEX_WIKI_RETRY_MIN_DELAY', 'retryMinDelay', 100, 5000, 1000],
    ['YANDEX_WIKI_RETRY_MAX_DELAY', 'retryMaxDelay', 1000, 60000, 10000],
  ] as const)('checks bounds and fallback for %s', (name, field, min, max, fallback) => {
    for (const bound of [min, max]) {
      vi.stubEnv(name, String(bound));
      expect(loadConfig()[field], `${name}=${bound}`).toBe(bound);
    }
    for (const invalid of ['invalid', String(min - 1), String(max + 1)]) {
      vi.stubEnv(name, invalid);
      expect(loadConfig()[field], `${name}=${invalid}`).toBe(fallback);
    }
  });

  it('uses the cache directory and default level for blank log path and unknown level', () => {
    const cache = resolve('wiki-cache');
    vi.stubEnv('XDG_CACHE_HOME', cache);
    vi.stubEnv('LOGS_DIR', '   ');
    vi.stubEnv('LOG_LEVEL', 'verbose');
    expect(loadConfig()).toMatchObject({
      logsDir: join(cache, 'mcp-server-yandex-wiki', 'logs'),
      logLevel: 'info',
    });
  });

  it('expands a home-relative log path ahead of XDG and applies rotation settings', () => {
    vi.stubEnv('XDG_CACHE_HOME', resolve('wiki-cache'));
    vi.stubEnv('LOGS_DIR', '  ~/wiki/logs  ');
    vi.stubEnv('LOG_LEVEL', ' debug ');
    vi.stubEnv('PRETTY_LOGS', 'true');
    vi.stubEnv('LOG_MAX_SIZE', '8192');
    vi.stubEnv('LOG_MAX_FILES', '4');
    expect(loadConfig()).toMatchObject({
      logsDir: resolve('wiki-home', 'wiki', 'logs'),
      logLevel: 'debug',
      prettyLogs: true,
      logMaxSize: 8192,
      logMaxFiles: 4,
    });
  });

  it('resolves relative logs from the Wiki package', () => {
    vi.stubEnv('LOGS_DIR', ' ./custom-logs ');
    expect(loadConfig().logsDir).toBe(resolve(import.meta.dirname, '../../../custom-logs'));
  });

  it('keeps an absolute log path outside the cache directory', () => {
    const logs = resolve('custom-logs');
    vi.stubEnv('LOGS_DIR', logs);
    expect(loadConfig().logsDir).toBe(logs);
  });

  it.each(['   ', ', , :read, pages: , grids:read:extra'])(
    'omits a filter with no usable entries: %s',
    (groups) => {
      vi.stubEnv('DISABLED_TOOL_GROUPS', groups);
      expect(loadConfig()).not.toHaveProperty('disabledToolGroups');
    }
  );

  it('normalizes and deduplicates mixed category and subcategory exclusions', () => {
    vi.stubEnv(
      'DISABLED_TOOL_GROUPS',
      'Grids, grids, Pages : Write, pages:read, PAGES:WRITE, :bad'
    );
    expect(loadConfig().disabledToolGroups).toEqual({
      includeAll: false,
      categories: new Set(['grids']),
      categoriesWithSubcategories: new Map([['pages', new Set(['write', 'read'])]]),
    });
  });

  it('warns about obsolete discovery options without dropping a subcategory-only filter', () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('TOOL_DISCOVERY_MODE', 'lazy');
    vi.stubEnv('ESSENTIAL_TOOLS', '');
    vi.stubEnv('DISABLED_TOOL_GROUPS', 'pages:write');
    expect(loadConfig().disabledToolGroups).toEqual({
      includeAll: false,
      categories: new Set(),
      categoriesWithSubcategories: new Map([['pages', new Set(['write'])]]),
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('TOOL_DISCOVERY_MODE'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ESSENTIAL_TOOLS'));
  });
});
