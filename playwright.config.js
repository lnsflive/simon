import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './test/browser',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:3189', viewport: { width: 1280, height: 900 } },
  webServer: { command: 'node scripts/serve.mjs', env: { PORT: '3189' }, url: 'http://127.0.0.1:3189', reuseExistingServer: !process.env.CI }
});
