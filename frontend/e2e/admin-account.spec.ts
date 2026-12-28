import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel } from './adminMock.js';

// Admin audit 2026-12-24, PR 12: My account (N6) and invitations (N15).

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const TOKEN = 'a'.repeat(43);
const CODES = Array.from({ length: 8 }, (_, i) => `MOCK${i}-CODE${i}`);
const writes = (calls: string[]) => calls.filter((c) => !c.startsWith('GET'));

test('an admin opens their account from the menu and changes their name', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path, method) =>
      method === 'PATCH' ? [200, { ok: true, displayName: 'Istiak I' }] : adminRead(path),
  });
  await openPanel(page);
  await openMenu(page);
  await page.getByRole('link', { name: 'My account' }).click();
  await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
  await expect(page.getByText('2 backup codes left.')).toBeVisible();
  await expect(page.getByText('Safari on iOS')).toBeVisible();
  const name = page.getByRole('textbox', { name: 'Your name' });
  await name.fill('Istiak I');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Name saved.')).toBeVisible();
  expect(writes(calls)).toEqual(['PATCH /api/admin/auth/account']);
  await openMenu(page);
  await expect(page.getByRole('region', { name: 'Your account' })).toContainText('Istiak I');
});

test('new backup codes: a wrong code says so, the right one shows them once', async ({ page }) => {
  let right = false;
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/mfa/backup-codes')
        ? right
          ? [200, { ok: true, backupCodes: CODES }]
          : [400, { ok: false, error: 'mfa_code_invalid' }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/account');
  await page.getByRole('button', { name: 'New backup codes' }).click();
  const dialog = page.getByRole('dialog', { name: 'New backup codes' });
  const code = dialog.getByRole('textbox');
  await code.fill('123456');
  await dialog.getByRole('button', { name: 'Make new codes' }).click();
  await expect(dialog.getByRole('alert')).toContainText('That code did not work');
  await expect(code).toHaveValue('');
  right = true;
  await code.fill('123456');
  await dialog.getByRole('button', { name: 'Make new codes' }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(8);
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await dialog.getByRole('button', { name: 'I have saved them' }).click();
  await expect(page.getByText(CODES[0]!)).toHaveCount(0);
});

test('sign out everywhere asks first and ends on the sign-in form', async ({ page }) => {
  const calls = await mockAdmin(page, { api: (path) => adminRead(path) });
  await openPanel(page);
  await page.goto('/admin/account');
  const button = page.getByRole('button', { name: 'Sign out everywhere' });
  const dialog = page.getByRole('alertdialog');
  await button.click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  expect(writes(calls)).toEqual([]);
  await button.click();
  await dialog.getByRole('button', { name: 'Sign out everywhere' }).click();
  await expect(page.locator('#admin-email')).toBeVisible();
  expect(writes(calls)).toEqual(['POST /api/admin/auth/sign-out-everywhere']);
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
  await page.goto('/admin/account');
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

test('the Servant invites an Ansar, and gets the link when the email fails', async ({ page }) => {
  let link: string | null = null;
  const calls = await mockAdmin(page, {
    api: (path, method) =>
      path.endsWith('/accounts/invites') && method === 'POST'
        ? [201, { ok: true, link, invite: { email: 'new@example.test' } }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/accounts');
  const card = page.getByRole('region', { name: 'Invite an Ansar' });
  await card.getByRole('button', { name: 'Invite', exact: true }).click();
  await card.getByRole('textbox', { name: 'Email' }).fill('new@example.test');
  await card.getByRole('button', { name: 'Sadaqah only' }).click();
  await card.getByRole('button', { name: 'Send the invitation' }).click();
  await expect(card.getByRole('status')).toHaveText('Invitation sent to new@example.test.');

  const old = card.getByRole('listitem').filter({ hasText: 'invited@example.test' });
  await expect(old).toContainText('the link has expired');
  link = `https://admin.example.test/admin/invite#${TOKEN}`;
  await old.getByRole('button', { name: /Send again/ }).click();
  await expect(card.getByRole('status')).toContainText(link);

  await old.getByRole('button', { name: /^Cancel/ }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Cancel the invitation' })
    .click();
  await expect
    .poll(() => writes(calls))
    .toEqual([
      'POST /api/admin/accounts/invites',
      'POST /api/admin/accounts/invites',
      'DELETE /api/admin/accounts/invites/i1',
    ]);
});

test("the Servant corrects an Ansar's name", async ({ page }) => {
  const calls = await mockAdmin(page, { api: (path) => adminRead(path) });
  await openPanel(page);
  await page.goto('/admin/accounts');
  const row = page.getByRole('row', { name: /ansar@example\.test/ });
  await row.getByRole('button', { name: 'Edit name' }).click();
  await row.getByRole('textbox', { name: 'Name of ansar@example.test' }).fill('Bilal');
  await row.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(row.getByRole('textbox')).toHaveCount(0);
  expect(writes(calls)).toEqual(['PATCH /api/admin/accounts/2/name']);
});

const invite = (hasLogin: boolean) => ({
  ok: true,
  invite: { email: 'new@example.test', displayName: 'Aminah', ansarDomain: 'general', hasLogin },
});

test('an invited person sets a password without signing in first', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/invite/open')
        ? [200, invite(false)]
        : path.endsWith('/invite/accept')
          ? [201, { ok: true, email: 'new@example.test', firebase: 'created' }]
          : undefined,
  });
  await page.goto(`/admin/invite#${TOKEN}`);
  await expect(page.getByLabel('Your name')).toHaveValue('Aminah');
  const axe = () => new AxeBuilder({ page }).analyze().then((r) => r.violations.map((v) => v.id));
  await expect.poll(axe).toEqual([]);
  const accept = page.getByRole('button', { name: 'Accept the invitation' });
  await page.getByLabel('Choose a password').fill('mock-only-value');
  await page.getByLabel('The same password again').fill('mock-other');
  await accept.click();
  await expect(page.getByRole('alert')).toContainText('The two passwords are different.');
  expect(calls.some((c) => c.endsWith('/invite/accept'))).toBe(false);
  await page.getByLabel('The same password again').fill('mock-only-value');
  await accept.click();
  await expect(page.getByRole('heading', { name: 'You are an Ansar now' })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the sign-in' }).click();
  await expect(page.locator('#admin-email')).toBeVisible();
  await expect.poll(axe).toEqual([]);
});

test('one with a Bustandeen account keeps its password', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/invite/open')
        ? [200, invite(true)]
        : path.endsWith('/invite/accept')
          ? [201, { ok: true, email: 'new@example.test', firebase: 'linked' }]
          : undefined,
  });
  await page.goto(`/admin/invite#${TOKEN}`);
  await expect(page.getByText('opens with the same password')).toBeVisible();
  await expect(page.getByLabel('Choose a password')).toHaveCount(0);
  await page.getByRole('button', { name: 'Accept the invitation' }).click();
  await expect(page.getByText('the password of your Bustandeen account')).toBeVisible();
});

test('a used, cancelled or cut-off link says so', async ({ page }) => {
  const error = 'This invitation has expired, was cancelled or was already used.';
  await mockAdmin(page, {
    api: (path) => (path.endsWith('/invite/open') ? [410, { ok: false, error }] : undefined),
  });
  await page.goto(`/admin/invite#${TOKEN}`);
  await expect(page.getByRole('alert')).toContainText(error);
  await page.goto('/admin');
  await page.goto('/admin/invite');
  await expect(page.getByRole('alert')).toContainText('This link is not complete');
});
