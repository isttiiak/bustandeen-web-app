import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead, SCREENS } from './adminData.js';
import { mockAdmin, openMenu, openPanel, servant, signIn, type Reply } from './adminMock.js';

// Admin audit 2026-12-24, PR 3 (B8, B16, Q1): every screen of the signed-in
// panel, with data, with a failing server, and with every action refused.

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'parallel' });

const BROKEN: Reply = [500, { ok: false, error: 'Internal server error' }];
const isSession = (path: string) => path.endsWith('/auth/session');
const ansar = (ansarDomain: string): Reply => [
  200,
  { ok: true, email: 'ansar@example.test', role: 'ansar', ansarDomain, mfa: 'ok' },
];

for (const colorScheme of ['dark', 'light'] as const) {
  test(`every screen shows its data, fits a phone and passes axe (${colorScheme})`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 812 });
    await mockAdmin(page, { api: adminRead });
    await openPanel(page);
    for (const [path, loaded] of SCREENS) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.getByText(loaded).first()).toBeVisible();
        await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
        await expect
          .poll(async () => {
            const axe = await new AxeBuilder({ page })
              .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
              .analyze();
            return axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`);
          })
          .toEqual([]);
      });
    }
  });
}

test('every screen says when it could not load, and Retry loads it', async ({ page }) => {
  test.setTimeout(60_000);
  let broken = true;
  await mockAdmin(page, {
    api: (path) => (isSession(path) ? servant : broken ? BROKEN : adminRead(path)),
  });
  await openPanel(page);
  for (const [path, loaded] of SCREENS) {
    await test.step(path, async () => {
      broken = true;
      await page.goto(path);
      const retry = page.getByRole('button', { name: /^Retry loading/ });
      await expect(retry.first()).toBeVisible();
      await expect(page.getByText(loaded)).toHaveCount(0);
      await expect(page.getByText('Loading…')).toHaveCount(0);
      broken = false;
      // Buttons go away one by one while their parts load.
      await expect(async () => {
        if (await retry.count()) await retry.first().click({ timeout: 500 });
        expect(await retry.count()).toBe(0);
      }).toPass({ timeout: 10_000 });
      await expect(page.getByText(loaded).first()).toBeVisible();
    });
  }
});

test('the tabs inside a screen say it too', async ({ page }) => {
  await mockAdmin(page, { api: (path) => (isSession(path) ? servant : BROKEN) });
  await openPanel(page);
  const failed = (what: string) => page.getByText(`Could not load ${what}.`);
  await page.goto('/admin/sadaqah');
  await page.getByRole('button', { name: 'Expenses' }).click();
  await expect(failed('the costs')).toBeVisible();
  await page.getByRole('button', { name: 'Analytics' }).click();
  await expect(failed('the quarters')).toBeVisible();
  await expect(failed('the donor analytics')).toBeVisible();
  await page.goto('/admin/broadcast');
  await page.getByRole('button', { name: 'Update emails' }).click();
  await expect(failed('the sent updates')).toBeVisible();
  await expect(failed('the recipients')).toBeVisible();
});

test('System health shows the parts that did load', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) => (path.endsWith('/ops/storage') ? BROKEN : adminRead(path)),
  });
  await page.goto('/admin/ops-health');
  await signIn(page);
  await expect(page.getByText('Could not load the database storage.')).toBeVisible();
  await expect(page.getByText('Firebase Admin')).toBeVisible();
  await expect(page.getByText('Nothing throttled in the last 24 hours.')).toBeVisible();
});

test('what waits: nothing is said until the server says it', async ({ page }) => {
  let broken = true;
  await mockAdmin(page, {
    api: (path) => (isSession(path) ? ansar('general') : broken ? BROKEN : undefined),
  });
  await openPanel(page);
  await expect(page.getByText('Could not load what is waiting.')).toBeVisible();
  await expect(page.getByText(/Nothing is waiting/)).toHaveCount(0);
  broken = false;
  await page.getByRole('button', { name: 'Retry loading what is waiting' }).click();
  await expect(page.getByText('Nothing is waiting. All caught up.')).toBeVisible();
});

test('each Ansar sees only their own area', async ({ page }) => {
  let domain = 'general';
  const calls = await mockAdmin(page, {
    api: (path) => (isSession(path) ? ansar(domain) : undefined),
  });
  await openPanel(page);
  const menu = page.getByRole('navigation', { name: 'Admin pages' }).getByRole('link');
  await openMenu(page);
  await expect(menu).toHaveText([
    'Home',
    'Zikr requests',
    'Feedback',
    'Reference checks',
    'Broadcast',
    'Moon sighting',
  ]);
  // The numbers are the Servant's: an Ansar's page does not even ask.
  expect(calls.filter((c) => /overview|daily/.test(c))).toEqual([]);
  await page.goto('/admin/users');
  await expect(page.getByText('Servant-only page.')).toBeVisible();
  domain = 'sadaqah';
  await page.goto('/admin');
  await openMenu(page);
  await expect(menu).toHaveText(['Home', 'Sadaqah']);
});

// Reads work and every write fails. Each action must reach the server and
// leave a visible message.
const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).first().click();
/** The panel's own "are you sure?". */
const yes = (page: Page, name: string) =>
  page.getByRole('alertdialog').getByRole('button', { name, exact: true }).click();
const ACTIONS: [name: string, path: string, act: (page: Page) => Promise<unknown>][] = [
  ['archive a message', '/admin/feedback', (p) => press(p, 'Archive')],
  [
    'mark as replied',
    '/admin/feedback',
    async (p) => {
      await press(p, 'Mark replied (sent via Zoho)');
      await yes(p, 'Mark replied');
    },
  ],
  [
    'delete a message',
    '/admin/feedback',
    async (p) => {
      await press(p, 'Delete');
      await yes(p, 'Delete');
    },
  ],
  [
    'reply to a message',
    '/admin/feedback',
    async (p) => {
      await press(p, 'Reply');
      await p.getByRole('textbox', { name: 'Your reply…' }).fill('Hello');
      await press(p, 'Review reply');
      await press(p, 'Send reply');
    },
  ],
  [
    'approve a zikr',
    '/admin/zikr-requests',
    async (p) => {
      await press(p, 'Review & approve');
      await press(p, 'Add to library & notify');
    },
  ],
  [
    'reject a zikr',
    '/admin/zikr-requests',
    async (p) => {
      await press(p, 'Reject');
      await press(p, 'Reject without email');
    },
  ],
  [
    'delete a library item',
    '/admin/zikr-requests',
    async (p) => {
      await press(p, 'Delete');
      await yes(p, 'Delete');
    },
  ],
  [
    'edit a library item',
    '/admin/zikr-requests',
    async (p) => {
      await press(p, 'Edit');
      await press(p, 'Save');
    },
  ],
  [
    'verify a donation',
    '/admin/sadaqah',
    async (p) => {
      await press(p, 'Verify');
      await press(p, 'Send verification email');
    },
  ],
  [
    'disable an account',
    '/admin/users/uid1',
    async (p) => {
      await press(p, 'Disable account');
      await press(p, 'Confirm disable');
    },
  ],
  [
    'deactivate a banner',
    '/admin/broadcast',
    async (p) => {
      await press(p, 'Deactivate');
      await yes(p, 'Deactivate');
    },
  ],
  [
    'publish a banner',
    '/admin/broadcast',
    async (p) => {
      await p.getByRole('textbox', { name: 'Banner title' }).fill('Title');
      await p.getByRole('textbox', { name: 'Banner details' }).fill('Details');
      await press(p, 'Publish');
    },
  ],
  [
    'deactivate an Ansar',
    '/admin/accounts',
    async (p) => {
      await press(p, 'Deactivate');
      await yes(p, 'Deactivate');
    },
  ],
  [
    'change an area',
    '/admin/accounts',
    async (p) => {
      await p
        .getByRole('row', { name: /ansar@/ })
        .getByRole('combobox')
        .selectOption('sadaqah');
      await press(p, 'Change area');
    },
  ],
];

for (const [failure, reply, words] of [
  ['the server fails', BROKEN, 'That did not go through'],
  ['there is no connection', 'abort', 'No answer from the server'],
] as const) {
  test(`every action says so when ${failure}`, async ({ page }) => {
    test.setTimeout(60_000);
    const calls = await mockAdmin(page, {
      api: (path, method) =>
        isSession(path) ? servant : method === 'GET' ? adminRead(path) : reply,
    });
    await openPanel(page);
    for (const [name, path, act] of ACTIONS) {
      await test.step(name, async () => {
        await page.goto(path);
        calls.length = 0;
        await act(page);
        await expect(page.getByText(words)).toBeVisible();
        expect(calls.filter((c) => !c.startsWith('GET'))).toHaveLength(1);
      });
    }
  });
}
