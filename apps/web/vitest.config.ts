import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify('test') },
  resolve: {
    mainFields: ['browser', 'module', 'main'],
    alias: {
      '@': `${import.meta.dirname}/src`,
      'virtual:pwa-register/react': `${import.meta.dirname}/src/testing/pwa-register-stub.ts`,
    },
  },
  test: {
    name: 'web',
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/testing/setup.ts'],
    restoreMocks: true,
    testTimeout: 20_000,
    // Bugsnag choisit sa version navigateur par le champ `browser`, que Node ignore.
    server: { deps: { inline: ['@bugsnag/js'] } },
  },
});
