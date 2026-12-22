import { resolveServerBundle } from '@fractalizer/mcp-cli';

export type BundleResolver = () => string;

export const defaultBundleResolver: BundleResolver = (): string =>
  resolveServerBundle({
    moduleUrl: import.meta.url,
    packageSpecifier: '@fractalizer/mcp-server-yandex-tracker/dist/yandex-tracker.bundle.cjs',
    // В поставке tsup объединяет CLI в dist/cli/bin/mcp-connect.js.
    relativePath: '../../yandex-tracker.bundle.cjs',
    serverName: 'Yandex Tracker',
  });
