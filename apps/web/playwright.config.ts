import { defineConfig, devices } from '@playwright/test';

const isCi = process.env.CI !== undefined;
// La barre finale compte : les tests ouvrent des adresses relatives.
const url = 'http://localhost:4317/fastqcm/';

// Le build de production doit exister : seul lui contient le service worker.
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: isCi ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: url, trace: 'retain-on-failure' },
  // Le Chromium complet est requis : la version « headless shell » ne contrôle pas l'installabilité.
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chromium' } }],
  webServer: {
    command: 'pnpm preview --port 4317 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
