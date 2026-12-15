import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3000';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm start --prefix server',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: {
      PORT: '3000',
      CORS_ORIGIN: baseURL,
      DB_HOST: process.env.E2E_DB_HOST || '127.0.0.1',
      DB_USER: process.env.E2E_DB_USER || 'root',
      DB_PASSWORD: process.env.E2E_DB_PASSWORD ?? process.env.DB_PASSWORD,
      DB_NAME: process.env.E2E_DB_NAME || 'tripsplit_test',
      JWT_SECRET: process.env.E2E_JWT_SECRET || 'local-e2e-only-secret-not-for-deployment-0123456789abcdef',
      JWT_EXPIRES: '2h',
    },
  },
});
