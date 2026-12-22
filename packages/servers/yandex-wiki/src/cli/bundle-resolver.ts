import { resolveServerBundle } from '@fractalizer/mcp-cli';

export type BundleResolver = () => string;

export const defaultBundleResolver: BundleResolver = (): string =>
  resolveServerBundle({
    moduleUrl: import.meta.url,
    packageSpecifier: '@fractalizer/mcp-server-yandex-wiki/dist/yandex-wiki.bundle.cjs',
    // В поставке tsup объединяет CLI в dist/cli/bin/mcp-connect.js.
    relativePath: '../../yandex-wiki.bundle.cjs',
    serverName: 'Yandex Wiki',
  });
