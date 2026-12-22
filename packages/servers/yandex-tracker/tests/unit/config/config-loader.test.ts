import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '#config';

describe('Tracker loadConfig', () => {
  beforeEach(() => {
    vi.stubEnv('YANDEX_TRACKER_TOKEN', 'test-token');
    vi.stubEnv('YANDEX_ORG_ID', 'test-org');
    vi.stubEnv('YANDEX_CLOUD_ORG_ID', undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    [5000, 1, 1, [5000, 1, 1]],
    [120000, 1000, 20, [120000, 1000, 20]],
    [4999, 0, 0, [30000, 200, 5]],
    [120001, 1001, 21, [30000, 200, 5]],
  ] as const)('checks Tracker limits for %i, %i, %i', (timeout, batch, concurrent, expected) => {
    vi.stubEnv('REQUEST_TIMEOUT', String(timeout));
    vi.stubEnv('MAX_BATCH_SIZE', String(batch));
    vi.stubEnv('MAX_CONCURRENT_REQUESTS', String(concurrent));
    const { requestTimeout, maxBatchSize, maxConcurrentRequests } = loadConfig();
    expect([requestTimeout, maxBatchSize, maxConcurrentRequests]).toEqual(expected);
  });

  it('resolves relative logs from the Tracker package', () => {
    vi.stubEnv('LOGS_DIR', ' ./custom-logs ');
    expect(loadConfig().logsDir).toBe(resolve(import.meta.dirname, '../../../custom-logs'));
  });

  it('omits invalid groups and parses subcategory exclusions', () => {
    vi.stubEnv('DISABLED_TOOL_GROUPS', 'issues:read:extra');
    expect(loadConfig()).not.toHaveProperty('disabledToolGroups');
    vi.stubEnv('DISABLED_TOOL_GROUPS', ' Issues : Write ');
    expect(loadConfig().disabledToolGroups).toEqual({
      includeAll: false,
      categories: new Set(),
      categoriesWithSubcategories: new Map([['issues', new Set(['write'])]]),
    });
  });
});
