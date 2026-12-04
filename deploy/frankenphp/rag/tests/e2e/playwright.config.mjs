// Runs against a built image or any app URL: GS_RAG_BASE=http://127.0.0.1:18080 npm test
// Uses the system Chrome (no browser download); override with GS_CHROME.
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  timeout: 60000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.GS_RAG_BASE || 'http://127.0.0.1:18080',
    launchOptions: { executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] },
    viewport: { width: 430, height: 900 },
  },
});
