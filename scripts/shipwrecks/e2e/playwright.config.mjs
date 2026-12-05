// Runs against any app URL: GS_SW_BASE=http://127.0.0.1:8891 npm test   (php -S 127.0.0.1:8891 dev-router.php from globalstatus/)
// Uses the system Chrome with software GL; override with GS_CHROME.
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  timeout: 120000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.GS_SW_BASE || 'http://127.0.0.1:8891',
    launchOptions: { executablePath: process.env.GS_CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
    viewport: { width: Number(process.env.GS_VW || 1280), height: Number(process.env.GS_VH || 800) },
  },
});
