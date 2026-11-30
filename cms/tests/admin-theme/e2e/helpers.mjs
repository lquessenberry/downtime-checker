// Shared helpers for the gs_admin Playwright suite.
import { expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
export const AXE_SOURCE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
export const SHOTS = process.env.GS_SHOTS || '/workspace/gs-admin-theme-shots';
mkdirSync(SHOTS, { recursive: true });

/** Collects page errors and console errors for the assertion at the end. */
export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|404 \(Not Found\)/.test(m.text())) {
      errors.push(`console: ${m.text()}`);
    }
  });
  return errors;
}

/**
 * Real touch input through the Chrome DevTools Protocol. Chrome turns these
 * into Pointer Events and honors touch-action, exactly like a phone.
 */
export async function swipe(page, from, to, { steps = 14, duration = 260 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const [x0, y0] = from;
  const [x1, y1] = to;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: Math.round(x0 + (x1 - x0) * t), y: Math.round(y0 + (y1 - y0) * t) }],
    });
    await page.waitForTimeout(duration / steps);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/** Center point of a locator's box. */
export async function center(locator) {
  const b = await locator.boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
}

/** Runs axe for WCAG 2.x A/AA and returns serious + critical violations. */
export async function axe(page, { exclude = [] } = {}) {
  await page.addScriptTag({ content: AXE_SOURCE });
  return page.evaluate(async (ex) => {
    const res = await window.axe.run(
      { exclude: ex.map((s) => [s]) },
      { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] },
    );
    return res.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(' ')), count: v.nodes.length }));
  }, exclude);
}

export async function noHorizontalOverflow(page) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, 'page must not scroll sideways').toBeLessThanOrEqual(iw + 1);
}

// Visible fields on a node form that have no help text under them.
export async function fieldsWithoutHelp(page) {
  return page.evaluate(() => {
    document.querySelectorAll('.gs-content form details').forEach((d) => { d.open = true; });
    const missing = [];
    document.querySelectorAll('.gs-content form [class*="field--name-"]').forEach((w) => {
      if (w.parentElement.closest('[class*="field--name-"]') || !w.checkVisibility()
        || !w.querySelector('input:not([type="hidden"]), select, textarea')) {
        return;
      }
      const desc = w.querySelector('.description');
      if (!desc || desc.textContent.trim().length < 10) {
        missing.push([...w.classList].find((c) => c.startsWith('field--name-')));
      }
    });
    return missing;
  });
}
