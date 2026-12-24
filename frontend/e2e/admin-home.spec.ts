import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel } from './adminMock.js';

// Admin audit 2026-12-24, PR 8 (E3, E4, E6 to E8, N1): the menu and Home.

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

test('Home lists what waits, oldest first, and filters it', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await expect(page.getByText('15 waiting, the oldest for 4 days.')).toBeVisible();
  const list = page.getByRole('region', { name: 'Waiting for you' });
  const rows = list.getByRole('listitem');
  await expect(rows).toHaveCount(8);
  await expect(list).toContainText('The 8 oldest of 15');
  await expect(rows.nth(0)).toContainText('4 days');
  await expect(rows.nth(1)).toContainText('2 days');
  await list.getByRole('button', { name: 'Zikr requests 2' }).click();
  await expect(rows).toHaveCount(2);
  await rows.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/admin\/zikr-requests$/);
});

test('the numbers open their page, and the last admin actions are shown', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  const recent = page.getByRole('region', { name: 'Recent admin activity' });
  await expect(recent.getByRole('listitem').first()).toContainText('Verified donation');
  await expect(recent.getByRole('listitem').first()).toContainText('3 h ago');
  await expect(recent.getByRole('link', { name: 'Open audit log' })).toHaveAttribute(
    'href',
    '/admin/audit-log'
  );
  await page
    .getByRole('main')
    .getByRole('link', { name: /Total users/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
});

test('the phone menu: counts, one tap to a page, and it closes', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  const header = page.getByRole('banner').first();
  expect((await header.boundingBox())!.height).toBeLessThan(56);
  await openMenu(page);
  const feedback = page.getByRole('link', { name: 'Feedback 12 waiting' });
  await expect(feedback).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  // Also the last button can be reached on a short phone.
  await page.getByRole('button', { name: 'Log out' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeInViewport();
  await feedback.click();
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  await expect(feedback).toHaveCount(0);
  // Tapping the page one is already on closes the menu too.
  await openMenu(page);
  await feedback.click();
  await expect(feedback).toHaveCount(0);
});

test('a count follows an action at once', async ({ page }) => {
  let left = 1;
  await mockAdmin(page, {
    api: (path, method) => {
      if (method !== 'GET' && path.includes('/feedback/')) left = 0;
      if (path.endsWith('/stats/queue'))
        return [200, { ok: true, counts: { feedback: left }, items: [] }];
      return adminRead(path);
    },
  });
  await openPanel(page);
  await page.goto('/admin/feedback');
  const dot = page.getByRole('button', { name: /Something is waiting/ });
  await expect(dot).toBeVisible();
  await page.getByRole('button', { name: 'Archive', exact: true }).first().click();
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  if (await confirm.count()) await confirm.getByRole('button', { name: 'Archive' }).click();
  await expect(dot).toHaveCount(0);
});

test('a wide screen has the sidebar, every page in it, and a way past it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  const menu = page.getByRole('navigation', { name: 'Admin pages' });
  await expect(menu.getByRole('link')).toHaveCount(12);
  await expect(page.getByRole('button', { name: /Menu$/ })).toBeHidden();
  await menu.getByRole('link', { name: 'Audit log' }).click();
  await expect(menu.getByRole('link', { name: 'Audit log' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(menu.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  await page.goto('/admin/users');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to the page' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page.locator('#admin-main')).toBeFocused();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
});

test('an admin chooses which emails they get (N2)', async ({ page }) => {
  let choices = { digest: true, newDonation: false, opsAlerts: true };
  let fail = false;
  const sent: string[] = [];
  await mockAdmin(page, {
    api: (path, method) => {
      if (!path.endsWith('/auth/email-choices')) return adminRead(path);
      if (method === 'PATCH') {
        sent.push(path);
        if (fail) return [400, { ok: false, error: 'Not possible now' }];
        choices = { ...choices, newDonation: true };
      }
      return [200, { ok: true, choices }];
    },
  });
  await openPanel(page);
  const card = page.getByRole('region', { name: 'Emails to me' });
  await expect(card.getByRole('checkbox')).toHaveCount(3);
  const donation = card.getByRole('checkbox', { name: /Every new donation/ });
  await expect(donation).not.toBeChecked();
  await donation.click();
  await expect(donation).toBeChecked();
  await expect(page.getByText('Saved.')).toBeVisible();
  // One that could not be saved goes back to what it was.
  fail = true;
  const digest = card.getByRole('checkbox', { name: /What waits for me/ });
  await digest.click();
  await expect(page.getByText('Not possible now')).toBeVisible();
  await expect(digest).toBeChecked();
  expect(sent).toHaveLength(2);
});

test('Home asks for the moon announcement when it is due (N14)', async ({ page }) => {
  const moon = { hijriYear: 1448, hijriMonth: 9, monthName: 'Ramadan' };
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/stats/queue')
        ? [200, { ok: true, counts: {}, items: [], moon }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.getByRole('link', { name: /Ramadan 1448: enter the committee's/ }).click();
  await expect(page).toHaveURL(/\/admin\/moon-sighting$/);
});
