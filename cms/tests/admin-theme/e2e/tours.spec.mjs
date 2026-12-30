// Start each shipped tour and step through every tip that applies to that page.
import { test, expect } from '@playwright/test';
import { trackErrors } from './helpers.mjs';

/**
 * path + the tip titles that should appear there (selectors that exist on
 * that page). Multi-route tours are walked on their primary admin screen,
 * plus a second screen when tips are unique to it.
 */
const TOURS = [
  {
    name: 'Admin dashboard and toolbar',
    path: '/admin',
    titles: [
      'Welcome to the Global Status CMS',
      'Back to this overview',
      'Administration navigation',
      'Color scheme',
      'Your account',
      'The same tools, listed out',
      'Guided tours',
    ],
  },
  {
    name: 'Content listing',
    path: '/admin/content',
    titles: [
      'All content, every type',
      'Type-specific lists',
      'Filter the list',
      'The results table',
      'Add content',
    ],
  },
  {
    name: 'Layers and wiring',
    path: '/admin/content/layers',
    titles: [
      'Layers are what the globe draws',
      'Related lists',
      'Find a layer',
      'Edit from the table',
    ],
  },
  {
    name: 'Data sources',
    path: '/admin/content/sources',
    titles: [
      'Sources feed the layers',
      'Layers sit next door',
      'Find a source',
      'Open a source to edit it',
    ],
  },
  {
    name: 'Pins',
    path: '/admin/content/pins',
    titles: [
      'Pins mark events on the globe',
      'Layers, sources and more',
      'Find a pin',
      'Edit a pin',
    ],
  },
  {
    name: 'Runtime, flags and labels',
    path: '/admin/content/wiring',
    titles: [
      'Wiring is the runtime plumbing',
      'Beside the layer lists',
      'Filter by type',
      'Flags, labels and endpoints',
    ],
  },
  {
    name: 'CRM and funnel',
    path: '/admin/content/contacts',
    titles: [
      'Contacts and the inbound funnel',
      'The rest of the CRM lists',
      'Filter contacts or campaigns',
      'Open a record',
      'Campaign attribution and ABM',
    ],
  },
  {
    name: 'Billing and pricing (plans)',
    path: '/admin/content/plans',
    titles: [
      'Plans, coupons and what /pricing shows',
      'Subscriptions and invoices',
      'Filter plans and coupons',
      'Edit a plan or coupon',
      'Subscriptions and revenue',
    ],
  },
  {
    name: 'Billing settings',
    path: '/admin/config/services/gs-billing',
    titles: [
      'Billing settings',
      'Grace period',
    ],
  },
  {
    name: 'Marketing',
    path: '/admin/content/marketing',
    titles: [
      'Campaigns, forms and landing pages',
      'Related marketing lists',
      'Filter campaigns and forms',
      'Edit a campaign or form',
      'Funnel and calendar',
    ],
  },
  {
    name: 'Mail settings',
    path: '/admin/config/services/gs-mail',
    titles: [
      'Mail goes out through Resend',
      'From name',
      'From email',
      'Save, but do not send a test to a real person',
    ],
  },
  {
    name: 'Support and wiki',
    path: '/admin/content/pages',
    titles: [
      'Wiki, help and tickets',
      'Switch between pages and tickets',
      'Filter pages or tickets',
      'Edit a page or a ticket',
    ],
  },
  {
    name: 'Licences (attributions)',
    path: '/attributions',
    titles: [
      'Third-party licences, in one place',
      'The attributions table',
    ],
  },
  {
    name: 'Licences (vocabulary)',
    path: '/admin/structure/taxonomy/manage/gs_license/overview',
    titles: [
      'Third-party licences, in one place',
      'Edit the licence terms',
    ],
  },
  {
    name: 'People and roles',
    path: '/admin/people',
    titles: [
      'Accounts on this CMS',
      'People, roles and permissions',
      'The account list',
      'Add a person',
      'Roles and permissions',
    ],
  },
  {
    name: 'App data',
    path: '/admin/content/app-data',
    titles: [
      "Data the globe's panels read",
      'Filter by type',
      'Agents and diseases grow over days',
      'Percentages by distance, never totals',
    ],
  },
  {
    name: 'Nuke Simulator control panel',
    path: '/admin/config/content/nuke-simulator',
    titles: [
      'The whole simulator on one screen',
      'The star sets the default weapon',
      'See it in the app',
      'Save with a note',
      'Plain fields are still here',
    ],
  },
  {
    name: 'Nuke Simulator settings (classic form)',
    path: '/admin/config/content/nuke-simulator/classic',
    titles: [
      'The simulator panel, without a code change',
      'Panel labels',
      'Save to publish',
    ],
  },
  {
    name: 'Layer panel settings',
    path: '/admin/config/content/layer-panel',
    titles: [
      'Counts and live feeds in the layer panel',
      'Counts stay on',
      'What visitors are told',
      'Save to publish',
    ],
  },
  {
    name: 'Ticker settings',
    path: '/admin/config/content/ticker',
    titles: [
      'The ticker along the bottom',
      'Added by the app',
      'Save to publish',
    ],
  },
  {
    name: 'Reports',
    path: '/admin/reports',
    titles: [
      'Status, logs and Global Status reports',
      'Pick a report',
    ],
  },
];

async function startTour(page) {
  const btn = page.locator('button.js-tour-start-toolbar');
  if (await btn.count()) {
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute('aria-disabled', 'false');
    await btn.click();
    return;
  }
  // Public pages (Stark) have no gs_admin top bar; start via the Tour API.
  await page.evaluate(() => {
    if (!window.Drupal?.tour?.setActive) {
      throw new Error('Drupal.tour.setActive is not available');
    }
    window.Drupal.tour.setActive(true);
  });
}

test.describe('guided tours', () => {
  test.skip(({ isMobile }) => isMobile, 'tours are walked on the desktop admin');

  for (const tour of TOURS) {
    test(`starts ${tour.name} and steps through every tip`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(tour.path);
      await startTour(page);

      const tip = page.locator('.shepherd-element.shepherd-enabled:not([hidden])');
      for (let i = 0; i < tour.titles.length; i += 1) {
        await expect(tip).toBeVisible();
        await expect(tip.locator('.shepherd-title, header, h3, .shepherd-header').first()).toContainText(tour.titles[i]);
        const next = tip.locator('footer button, .shepherd-footer button, .button--primary').last();
        await expect(next).toBeVisible();
        const last = i === tour.titles.length - 1;
        if (last) {
          await expect(next).toContainText(/End tour|Close/i);
        } else {
          await expect(next).toContainText(/Next/i);
        }
        await next.click();
      }
      await expect(tip).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});
