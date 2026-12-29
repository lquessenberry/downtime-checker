// Playwright config for the read-only dev preview checks (tests/playwright).
// Runs against https://dev.<domain>/ only; see sites.mjs for the host guard.
// Uses the system Chrome so no browser download is needed (override with GS_CHROME).
import { defineConfig } from '@playwright/test';

const chrome = process.env.GS_CHROME || '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './specs',
  timeout: 240_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,            // dev is a small machine: one page at a time
  retries: 2,            // dev sometimes answers 503 under load
  reporter: [['list'], ['./reporter.mjs']],
  outputDir: './test-results',
  use: {
    launchOptions: { executablePath: chrome },
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    ignoreHTTPSErrors: false,
    trace: 'off',
    screenshot: 'off',
    actionTimeout: 30_000,
    navigationTimeout: 90_000,
  },
});
