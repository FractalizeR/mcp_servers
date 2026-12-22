import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseBoundedInt, resolveLogsDir } from '../../src/index.js';

describe('parseBoundedInt', () => {
  it.each([undefined, '', ' ', 'bad', '-1', '11'])('falls back for %s', (value) => {
    expect(parseBoundedInt(value, 3, 0, 10)).toBe(3);
  });

  it.each([
    ['0', 0],
    ['10', 10],
    [' +08ms', 8],
    ['4.9', 4],
  ] as const)('accepts the decimal prefix of %s within inclusive bounds', (value, expected) => {
    expect(parseBoundedInt(value, 3, 0, 10)).toBe(expected);
  });
});

describe('resolveLogsDir', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads the cache location on each call and prioritizes explicit paths', () => {
    const root = resolve('server');
    const logs = (value?: string): string => resolveLogsDir(value, root, 'app', 'logs');
    vi.stubEnv('XDG_CACHE_HOME', '');
    expect(logs()).toBe(join(homedir(), '.cache', 'app', 'logs'));
    vi.stubEnv('XDG_CACHE_HOME', resolve('cache'));
    expect(logs('  ')).toBe(resolve('cache', 'app', 'logs'));
    expect(logs(' ~/custom ')).toBe(join(homedir(), 'custom'));
    expect(logs('./custom')).toBe(join(root, 'custom'));
  });
});
