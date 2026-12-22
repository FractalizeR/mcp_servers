import { defineConfig, mergeConfig } from 'vitest/config';
import path from 'node:path';
import { sharedConfig } from '../../../vitest.shared.ts';

export default mergeConfig(
  sharedConfig,
  defineConfig({
    test: {
      // Package-specific настройки
      name: 'cli',
    },
    resolve: {
      alias: {
        // Поддержка subpath imports
        '@fractalizer/mcp-cli': path.resolve(import.meta.dirname, './src'),
        '@fractalizer/mcp-cli/*': path.resolve(import.meta.dirname, './src/*'),
        '#cli': path.resolve(import.meta.dirname, './src'),
        '#cli/*': path.resolve(import.meta.dirname, './src/*'),
        '#types': path.resolve(import.meta.dirname, './src/types.ts'),
      },
    },
  })
);
