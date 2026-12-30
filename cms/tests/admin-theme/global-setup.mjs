// Logs in once with a one-time link from drush (never printed) and saves the
// session for all tests. Only ever pointed at a local throwaway site.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cms = path.resolve(here, '../..');

export default async function globalSetup(config) {
  const baseURL = config.projects[0].use.baseURL;
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(baseURL)) {
    throw new Error(`Refusing to run admin-theme tests against a non-local site: ${baseURL}`);
  }
  const link = execFileSync(path.join(cms, 'vendor/bin/drush'), ['user:login', `--uri=${baseURL}`, '--no-browser'], {
    cwd: cms,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
  const browser = await chromium.launch(config.projects[0].use.launchOptions);
  const page = await browser.newPage();
  await page.goto(link);
  await page.waitForURL(/\/user\/\d+/);
  mkdirSync(path.join(here, '.auth'), { recursive: true });
  await page.context().storageState({ path: path.join(here, '.auth/admin.json') });
  await browser.close();
}
