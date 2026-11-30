// Playwright config for the gs_admin theme. Runs against a local throwaway
// install (scripts/admin-theme-test.sh). Uses the system Chrome so no browser
// download is needed; override with GS_CHROME=/path/to/chrome.
import { defineConfig } from '@playwright/test';

const chrome = process.env.GS_CHROME || '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  retries: 0,
  reporter: [['list']],
  globalSetup: './global-setup.mjs',
  use: {
    baseURL: process.env.GS_BASE_URL || 'http://127.0.0.1:8899',
    storageState: '.auth/admin.json',
    launchOptions: { executablePath: chrome },
    trace: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      // Smallest supported phone: runs the mobile-first spec only (the older
      // gesture specs use 390px coordinates).
      name: 'mobile-360',
      testMatch: /(mobile-first|field-help)\.spec\.mjs/,
      use: {
        viewport: { width: 360, height: 780 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        colorScheme: 'dark',
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      },
    },
    {
      name: 'desktop',
      use: { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' },
    },
    {
      name: 'mobile',
      use: {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        colorScheme: 'dark',
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      },
    },
  ],
});
