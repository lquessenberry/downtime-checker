// Category navigation on a multidev preview.
// GS_NAV_BASE_URL=https://globalstatus-cms-multidev-<PR>.fly.dev
// GS_NAV_STORAGE_STATE=/path/to/private/session.json
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './category-nav',
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: process.env.GS_NAV_OUTPUT || './test-results/category-nav',
  use: {
    launchOptions: { executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome' },
    trace: 'off',
    screenshot: 'only-on-failure',
    actionTimeout: 20_000,
    navigationTimeout: 90_000,
  },
});
