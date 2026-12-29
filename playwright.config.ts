import { defineConfig } from '@playwright/test';
const port = Number(process.env.ADMIN_TEST_PORT ?? 5186);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid test port');
const baseURL = 'http://localhost:' + port;
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  expect: { timeout: process.env.CI ? 15000 : 5000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'corepack yarn vite --mode local-dev --host localhost --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
