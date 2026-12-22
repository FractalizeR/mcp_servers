import { defineConfig, mergeConfig } from 'vitest/config';
import path from 'node:path';
import { sharedConfig } from '../../../vitest.shared.ts';

export default mergeConfig(
  sharedConfig,
  defineConfig({
    test: {
      // Package-specific настройки
      name: 'core',
    },
    resolve: {
      alias: {
        // Поддержка subpath imports
        '@fractalizer/mcp-core': path.resolve(import.meta.dirname, './src'),
        '@fractalizer/mcp-core/*': path.resolve(import.meta.dirname, './src/*'),
        '@fractalizer/mcp-infrastructure': path.resolve(
          import.meta.dirname,
          '../infrastructure/src'
        ),
        '@fractalizer/mcp-infrastructure/*': path.resolve(
          import.meta.dirname,
          '../infrastructure/src/*'
        ),
      },
    },
  })
);
