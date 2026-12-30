// Read-only capture of the App preview on staging. Types into a form but never saves.
// The one-time login link is generated on the machine and kept in memory only.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const B = 'https://globalstatus-cms-stage.fly.dev';
const OUT = process.env.OUT || new URL('./shots/app-preview', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const X0 = (cmd) => execFileSync(process.env.FLYCTL || (process.env.HOME ? process.env.HOME + '/.fly/bin/flyctl' : 'flyctl'), ['machine', 'exec', '8279e6c7919548', '-a', 'globalstatus-cms-stage', '--timeout', '120', `su app -s /bin/sh -c 'cd /app && ${cmd}'`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
execFileSync('curl', ['-s', '-o', '/dev/null', '--max-time', '90', `${B}/healthz`]);
const X = (cmd) => { for (let k = 0; k < 3; k++) { try { return X0(cmd); } catch { execFileSync('sleep', ['5']); } } console.log('exec failed'); process.exit(1); };
const nid = (X(`drush ev "echo \\\\Drupal::entityQuery(\\"node\\")->accessCheck(FALSE)->condition(\\"type\\",\\"gs_layer\\")->condition(\\"field_machine_name\\",\\"quakes\\")->execute() ? current(\\\\Drupal::entityQuery(\\"node\\")->accessCheck(FALSE)->condition(\\"type\\",\\"gs_layer\\")->condition(\\"field_machine_name\\",\\"quakes\\")->execute()) : 0;"`).match(/\d+/) || ['0'])[0];
const link = (X(`drush user:login --uri=${B} --no-browser`).match(/https:\/\/\S+\/user\/reset\/\S+/) || [''])[0];
if (!link) { console.log('no login link'); process.exit(1); }
console.log('quakes nid', nid);
process.on('unhandledRejection', (e) => { console.log('ERROR', String(e && e.message || e).split('\n')[0].replace(/gsp1\.[\w.-]+/g, '[token]')); process.exit(1); });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 }, colorScheme: 'dark' });
const page = await ctx.newPage();
await page.goto(link);
const login = page.locator('input[type=submit], button[type=submit]').filter({ hasText: /log in/i });
if (await login.count()) await Promise.all([page.waitForLoadState('domcontentloaded'), login.first().click()]);
const status = () => page.locator('[data-gs-preview-status]').first().textContent();
const waitConnected = async () => {
  await page.frameLocator('[data-gs-preview-frame]').locator('[data-gs-preview-banner]').waitFor({ timeout: 90000 });
  await page.waitForFunction(() => /Connected|Live|Up to date|Applied/i.test(document.querySelector('[data-gs-preview-status]')?.textContent || ''), null, { timeout: 90000 });
  await page.waitForTimeout(4000);
};
if (!process.env.ONLY_TOUR) {
// 1. Edit form with the pane, live label (not saved).
await page.goto(`${B}/node/${nid}/edit`, { waitUntil: 'domcontentloaded' });
await page.evaluate(() => localStorage.removeItem('gs-preview-pane'));
await page.reload({ waitUntil: 'domcontentloaded' });
await page.screenshot({ path: `${OUT}/form-button.png` });
const t0 = Date.now();
await page.click('[data-gs-preview-toggle]');
await waitConnected();
console.log('form connected', Date.now() - t0, 'ms:', await status());
await page.screenshot({ path: `${OUT}/form-pane.png` });
const title = page.locator('input[name="title[0][value]"]');
const orig = await title.inputValue();
await title.fill(orig + ' (preview)');
const t1 = Date.now();
await page.frameLocator('[data-gs-preview-frame]').locator('button[data-layer-toggle="quakes"] .layer-name').filter({ hasText: '(preview)' }).first().waitFor({ state: 'attached', timeout: 20000 });
console.log('live label', Date.now() - t1, 'ms');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/form-live-label.png` });
await title.fill(orig);
await page.waitForTimeout(800);
// 2. App preview page, three devices.
await page.goto(`${B}/admin/gs/preview`, { waitUntil: 'domcontentloaded' });
await waitConnected();
for (const d of ['desktop', 'tablet', 'phone']) {
  await page.click(`[data-gs-device="${d}"]`);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/page-${d}.png` });
}
await page.click('[data-gs-device="desktop"]');
}
// 3. Tour tips.
await page.goto(`${B}/admin/gs/preview?tour=1`, { waitUntil: 'domcontentloaded' });
await waitConnected().catch(() => {});
for (let i = 1; i <= 12; i++) {
  const tip = page.locator('.shepherd-element:visible').first();
  if (!(await tip.count())) { if (i === 1) { await page.waitForTimeout(3000); if (!(await page.locator('.shepherd-element:visible').count())) { console.log('no tour'); break; } } else break; }
  await page.waitForTimeout(700);
  console.log('tip', i, (await page.locator('.shepherd-element:visible .shepherd-title, .shepherd-element:visible h3').first().textContent().catch(() => '')).trim());
  await page.screenshot({ path: `${OUT}/tour-tip${String(i).padStart(2, '0')}.png` });
  const next = page.locator('.shepherd-element:visible .shepherd-button').filter({ hasText: /next/i });
  if (!(await next.count())) { console.log('tour tips', i); break; }
  await next.first().click();
  await page.waitForTimeout(1200);
}
// 4. Phone-width CMS form sheet.
await page.evaluate(() => localStorage.removeItem('gs-preview-pane'));
const m = await ctx.newPage();
await m.setViewportSize({ width: 390, height: 844 });
await m.goto(`${B}/node/${nid}/edit`, { waitUntil: 'domcontentloaded' });
console.log('phone pane open on load:', await m.locator('#gs-preview-pane:not([hidden])').count());
await m.click('[data-gs-preview-toggle]');
await m.frameLocator('[data-gs-preview-frame]').locator('[data-gs-preview-banner]').waitFor({ timeout: 90000 });
await m.waitForTimeout(5000);
await m.screenshot({ path: `${OUT}/form-phone-sheet.png` });
await m.click('[data-gs-preview-toggle], [data-gs-preview-close]').catch(() => {});
await page.evaluate(() => localStorage.removeItem('gs-preview-pane'));
await browser.close();
console.log('done');
