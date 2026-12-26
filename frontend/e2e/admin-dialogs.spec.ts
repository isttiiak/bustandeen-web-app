import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel, servant, signIn } from './adminMock.js';

// Admin audit 2026-12-24, PR 7: forgot password (E1), work kept when the
// session ends (E2), dialogs and menus by keyboard (E5, E9).

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const expectAccessible = (page: Page) =>
  // Polled: a card that is still fading in has too little contrast.
  expect
    .poll(async () => {
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      return axe.violations.map((v) => v.id);
    })
    .toEqual([]);

test('forgot password: the same words for every address, and a way back', async ({ page }) => {
  let reply: [number, unknown] = [429, { ok: false, error: 'Too many reset requests. Wait.' }];
  const calls = await mockAdmin(page, {
    api: (path) => (path.endsWith('/forgot-password') ? reply : undefined),
  });
  await page.goto('/admin');
  await page.locator('#admin-email').fill('someone@example.test');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByLabel('Admin email')).toHaveValue('someone@example.test');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByRole('alert')).toContainText('Too many reset requests');

  reply = [200, { ok: true }];
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByText('If this is an admin account, a link was sent')).toBeVisible();
  expect(calls.filter((c) => c === 'POST /api/admin/auth/forgot-password')).toHaveLength(2);
  await page.getByRole('button', { name: 'Back to sign in' }).click();
  await expect(page.locator('#admin-password')).toBeVisible();
});

/** The server says the session is over until the admin signs in again. */
const endingSession = async (page: Page) => {
  const session = { over: false, email: 'servant@example.test' };
  const calls = await mockAdmin(page, {
    api: (path) => {
      if (path.endsWith('/auth/session'))
        return [200, { ...(servant[1] as object), email: session.email }];
      return session.over ? [401, { ok: false, error: 'admin_session_expired' }] : adminRead(path);
    },
  });
  await openPanel(page);
  await page.goto('/admin/compose-email');
  await page.getByRole('button', { name: 'Custom recipient' }).click();
  await page.locator('#compose-to').fill('friend@example.test');
  await page.locator('#compose-subject').fill('Salam');
  await page.locator('#compose-body').fill('A long letter');
  await page.getByRole('button', { name: 'Review & send' }).click();
  await page.waitForLoadState('networkidle');
  session.over = true;
  await page.getByRole('button', { name: 'Send this email' }).click();
  await expect(page.getByText('Your page is still open')).toBeVisible();
  return { session, calls };
};

test('a letter survives the end of the session', async ({ page }) => {
  const { session } = await endingSession(page);
  await expect(page.getByText('A long letter')).toBeHidden();
  await expect(page.locator('#admin-email')).toHaveValue('servant@example.test');
  await expectAccessible(page);

  session.over = false;
  await signIn(page);
  await expect(page.getByText('A long letter')).toBeVisible();
  await page.getByRole('button', { name: 'Send this email' }).click();
  await expect(page.getByText('Email sent.')).toBeVisible();
});

test('the page that waits belongs to its own admin only', async ({ page }) => {
  const { session } = await endingSession(page);
  session.over = false;
  session.email = 'other@example.test';
  await signIn(page);
  await page.getByRole('button', { name: 'Custom recipient' }).click();
  await expect(page.locator('#compose-body')).toHaveValue('');
});

test('closing the waiting page forgets it', async ({ page }) => {
  const { session } = await endingSession(page);
  await page.getByRole('button', { name: 'Close my page and sign out' }).click();
  await expect(page.locator('#admin-email')).toHaveValue('');
  session.over = false;
  await signIn(page);
  await page.getByRole('button', { name: 'Custom recipient' }).click();
  await expect(page.locator('#compose-body')).toHaveValue('');
});

test('a draft is still there after a look at another page, and never in storage', async ({
  page,
}) => {
  await mockAdmin(page, { api: (path) => adminRead(path) });
  await openPanel(page);
  const go = async (name: string) => {
    await openMenu(page);
    const menu = page.getByRole('navigation', { name: 'Admin pages' });
    await menu.getByRole('link', { name: new RegExp(`^${name}`) }).click();
  };
  await go('Broadcast');
  await page.getByRole('textbox', { name: 'Banner title' }).fill('Half a title');
  await go('Feedback');
  await expect(page.getByRole('heading', { name: 'Feedback', exact: true })).toBeVisible();
  await go('Broadcast');
  await expect(page.getByRole('textbox', { name: 'Banner title' })).toHaveValue('Half a title');
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(stored).not.toContain('Half a title');
});

test('10 minutes before the end it says so, and the password starts it again', async ({ page }) => {
  let age = 12 * 3600 - 5 * 60;
  await mockAdmin(page, { api: (path) => adminRead(path), passwordAge: () => age });
  await openPanel(page);
  await expect(page.getByText(/Your session ends at/)).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  const dialog = page.getByRole('dialog', { name: 'Confirm it is you' });
  await expect(dialog).toContainText('another 12 hours');
  age = 0;
  await dialog.locator('input').fill('mock-only-value');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/Your session ends at/)).toHaveCount(0);
});

test('the menu and the password dialog close on Escape and give the focus back', async ({
  page,
}) => {
  await mockAdmin(page, { api: (path) => adminRead(path) });
  await openPanel(page);
  const menu = page.getByRole('button', { name: /^(Something is waiting\. ?)?Menu$/ });
  const home = page.getByRole('navigation', { name: 'Admin pages' }).getByRole('link').first();
  await menu.press('Enter');
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  // The page under the open menu is out of reach.
  await expect(page.getByRole('heading', { name: 'Admin overview' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(home).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.press('Enter');
  await page.getByRole('link', { name: 'My account' }).press('Enter');

  const password = page.getByRole('button', { name: 'Change password' });
  await password.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Change your admin password' });
  await expect(dialog.getByLabel('Current password')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Change password' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByLabel('Current password')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(password).toBeFocused();
});

test('a person opens by keyboard, and in a new tab', async ({ page, context }) => {
  await mockAdmin(page, { api: (path) => adminRead(path) });
  await openPanel(page);
  await page.goto('/admin/users');
  const link = page.locator('tbody a[href^="/admin/users/"]').first();
  const href = (await link.getAttribute('href'))!;
  const tab = context.waitForEvent('page');
  await link.click({ modifiers: ['ControlOrMeta'] });
  await (await tab).close();
  expect(new URL(page.url()).pathname).toBe('/admin/users');
  await link.press('Enter');
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});
