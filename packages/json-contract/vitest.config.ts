import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'json-contract',
    environment: 'node',
    include: ['src/**/*.test.ts'],
    restoreMocks: true,
  },
});
