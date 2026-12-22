import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['packages/*/vitest.config.ts', 'apps/*/vitest.config.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['packages/*/src/**/*.ts', 'apps/web/src/**/*.{ts,tsx}'],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
        '**/index.ts',
        '**/testing.ts',
        'apps/web/src/testing/**',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
        'packages/domain/src/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'packages/json-contract/src/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'packages/application/src/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
      },
    },
  },
});
