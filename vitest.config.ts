import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['packages/framework/*/vitest.config.ts', 'packages/servers/*/vitest.config.ts'],
    // Coverage агрегируется здесь
    coverage: {
      // Включаем все packages в coverage
      include: ['packages/**/src/**/*.ts'],

      // Providers и reporters
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],

      // Exclude patterns
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/index.ts',
        '**/*.config.{ts,js,mjs}',
        '**/tests/**',
        '**/scripts/**',
      ],

      // Пороги покрытия
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90,
        autoUpdate: false,
        perFile: false,
      },
    },
  },
});
