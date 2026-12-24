import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openPanel } from './adminMock.js';

// Admin audit 2026-12-24, PR 5: changing or removing an admin's access asks
// first and names the person (S2), and a deleted account leaves a reason (S5).

const read = (path: string) => adminRead(path);
const writes = (calls: string[]) => calls.filter((c) => !c.startsWith('GET'));

test("an Ansar's access changes only after a yes that names them", async ({ page }) => {
  const calls = await mockAdmin(page, { api: read });
  await openPanel(page);
  await page.goto('/admin/accounts');
  const row = page.getByRole('row', { name: /ansar@example\.test/ });
  const area = row.getByRole('combobox');
  const dialog = page.getByRole('alertdialog');

  await area.selectOption('sadaqah');
  await expect(dialog).toContainText('ansar@example.test');
  await expect(dialog).toContainText('no longer see zikr requests');
  const { violations } = await new AxeBuilder({ page }).include('[role="alertdialog"]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(area).toHaveValue('general');

  await row.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog).toContainText('ansar@example.test');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
  expect(writes(calls)).toEqual([]);

  await area.selectOption('sadaqah');
  await dialog.getByRole('button', { name: 'Change area' }).click();
  await expect(page.getByText('Area changed.')).toBeVisible();
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect
    .poll(() => writes(calls))
    .toEqual(['PATCH /api/admin/accounts/2/domain', 'PATCH /api/admin/accounts/2/active']);
});

test('deleting an account: what goes, what stays, their email typed, and the reason', async ({
  page,
}) => {
  const calls = await mockAdmin(page, { api: read });
  await openPanel(page);
  await page.goto('/admin/users/uid1');
  await page.getByRole('button', { name: 'Delete this account' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Kept' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  const yes = dialog.getByRole('button', { name: 'Delete for good' });
  const typed = dialog.getByRole('textbox', { name: /to confirm$/ });
  await expect(typed).toBeFocused();
  await expect(yes).toBeDisabled();
  await typed.fill('person2@example.test');
  await typed.press('Enter');
  await expect(yes).toBeDisabled();
  expect(writes(calls)).toEqual([]);

  await typed.fill('Person1@example.test ');
  await dialog.getByRole('textbox', { name: /Reason for deleting/ }).fill('Asked us to');
  const sent = page.waitForRequest((r) => r.method() === 'DELETE');
  await yes.click();
  expect((await sent).postDataJSON()).toEqual({ reason: 'Asked us to' });
  await expect(page).toHaveURL(/\/admin\/users$/);
});

test('the audit log names sign-ins, re-linked logins and opened people', async ({ page }) => {
  const entry = (action: string, metadata: object) => ({
    _id: action,
    actorEmail: 'ansar@example.test',
    actorRole: 'ansar',
    action,
    targetType: 'AdminAccount',
    targetId: '5f00000000000abc123',
    metadata,
    createdAt: '2026-12-24T06:00:00Z',
  });
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/audit-log')
        ? [
            200,
            {
              entries: [
                entry('account.signIn', { browser: 'Chrome', system: 'Windows' }),
                entry('account.relinked', { browser: 'Safari', system: 'iOS' }),
                entry('user.view', {}),
              ],
              total: 3,
            },
          ]
        : read(path),
  });
  await openPanel(page);
  await page.goto('/admin/audit-log');
  const signIn = page.getByRole('row', { name: /Entered their password/ });
  await expect(signIn).toContainText('Browser: Chrome');
  await expect(signIn).toContainText('System: Windows');
  await expect(page.getByRole('row', { name: /Connected to a new Firebase login/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Opened a person's details/ })).toBeVisible();
  await expect(page.getByText(/Sign-ins are kept for 90 days/)).toBeVisible();
});
