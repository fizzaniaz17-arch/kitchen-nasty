import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  timeout: 30000,
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'admin',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:5173',
      },
      testMatch: 'admin/**/*.spec.ts',
    },
    {
      name: 'storefront',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:5174',
      },
      testMatch: 'storefront/**/*.spec.ts',
    },
    {
      name: 'student-3',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.STUDENT3_STOREFRONT_URL || 'http://localhost:5174',
        ...(process.env.STUDENT3_ZAP_PROXY
          ? { proxy: { server: process.env.STUDENT3_ZAP_PROXY, bypass: process.env.STUDENT3_ZAP_PROXY_BYPASS || '<-loopback>' } }
          : {}),
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
      },
      testMatch: 'student-3/**/*.spec.ts',
    },
  ],
  webServer: [
    {
      command: 'npm run dev:server',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !process.env.CI,
      env: { NODE_ENV: 'test' },
      timeout: 30000,
    },
    {
      command: process.env.STUDENT3_ZAP_PROXY
        ? 'npm run dev -w packages/admin -- --host 0.0.0.0'
        : 'npm run dev:admin',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
    {
      command: process.env.STUDENT3_ZAP_PROXY
        ? 'npm run dev -w packages/storefront -- --host 0.0.0.0'
        : 'npm run dev:storefront',
      url: 'http://localhost:5174',
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
  ],
});
