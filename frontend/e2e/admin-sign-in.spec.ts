import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel, servant, signIn } from './adminMock.js';

// Admin audit 2026-12-24, PR 1: signing in to the panel, with Firebase and the
// API answered by e2e/adminMock.ts.

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const REQUESTS = '/admin/zikr-requests';
const form = '#admin-email';
const panel = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: /Menu$/ });

test('a refused session goes back to the form, and signing in again works', async ({ page }) => {
  let refuse = false;
  await mockAdmin(page, {
    api: (path) =>
      refuse && !path.endsWith('/auth/session')
        ? [401, { ok: false, error: 'admin_session_required' }]
        : adminRead(path),
  });
  await page.goto('/admin');
  await signIn(page);
  await expect(panel(page)).toBeVisible();

  // Home's own requests must be answered first, or they are the refused ones.
  await page.waitForLoadState('networkidle');
  refuse = true;
  await openMenu(page);
  await page.locator(`a[href="${REQUESTS}"]:visible`).first().click();
  await expect(page.locator(form)).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('not registered');

  refuse = false;
  await signIn(page);
  await expect(panel(page)).toBeVisible();
});

for (const [name, reply, title] of [
  ['a server error', [500, { ok: false, error: 'x' }], 'Could not reach the server'],
  ['no network', 'abort', 'Could not reach the server'],
  ['a rate limit', [429, { ok: false, error: 'x' }], 'Too many tries'],
] as const) {
  test(`${name} keeps the sign-in and offers another try`, async ({ page }) => {
    let down = true;
    await mockAdmin(page, {
      api: (path) =>
        path.endsWith('/auth/session') ? (down ? (reply as typeof servant) : servant) : undefined,
    });
    await page.goto('/admin');
    await signIn(page);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByText('not registered')).toHaveCount(0);
    // Polled: the card fades in, and half-faded text has too little contrast.
    await expect
      .poll(async () => {
        const axe = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        return axe.violations.map((v) => v.id);
      })
      .toEqual([]);

    down = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(panel(page)).toBeVisible();
  });
}

const refusal = (message: string) => [400, { error: { code: 400, message } }] as typeof servant;
for (const [name, reply, text, kept] of [
  ['a wrong password', refusal('INVALID_LOGIN_CREDENTIALS'), 'Incorrect email or password', ''],
  ['no network', 'abort', 'Could not reach the sign-in service', 'mock-only-value'],
  [
    'too many attempts',
    refusal('TOO_MANY_ATTEMPTS_TRY_LATER'),
    'Too many attempts',
    'mock-only-value',
  ],
  ['a disabled account', refusal('USER_DISABLED'), 'switched off', 'mock-only-value'],
] as const) {
  test(`the form names the problem: ${name}`, async ({ page }) => {
    await mockAdmin(page, {
      firebase: (op) => (op === 'signInWithPassword' ? (reply as typeof servant) : undefined),
    });
    await page.goto('/admin');
    await signIn(page);
    await expect(page.getByRole('alert')).toContainText(text);
    await expect(page.locator('#admin-password')).toHaveValue(kept);
  });
}

test('the next admin in the same tab loads their own data', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path) =>
      path === '/api/admin/zikr-requests'
        ? [200, { ok: true, requests: [], total: 0, page: 1, limit: 50 }]
        : undefined,
  });
  const lists = () => calls.filter((c) => c === 'GET /api/admin/zikr-requests').length;
  await page.goto(REQUESTS);
  await signIn(page);
  await expect.poll(lists).toBe(1);
  await openMenu(page);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.locator(form)).toBeVisible();
  await expect(page.locator(form)).toHaveValue('');
  await signIn(page);
  await expect.poll(lists).toBe(2);
});

test('a changed password is reported as changed when only the last step fails', async ({
  page,
}) => {
  let down = true;
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/password-changed')
        ? down
          ? [503, { ok: false, error: 'admin_unavailable' }]
          : [200, { ok: true }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/account');
  await page.getByRole('button', { name: 'Change password' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Current password').fill('mock-only-value');
  await dialog.getByLabel('New password', { exact: true }).fill('mock-new-value');
  await dialog.getByLabel('New password again').fill('mock-new-value');
  await dialog.getByRole('button', { name: 'Change password' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Password changed');

  down = false;
  await dialog.getByRole('button', { name: 'Try again to end them' }).click();
  await expect(dialog.getByRole('status')).toContainText('has to sign in again');
});
