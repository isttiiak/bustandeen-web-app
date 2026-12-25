import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openPanel, servant } from './adminMock.js';

// Admin audit 2026-12-24, PR 13: the search (N3), CSV files (N12) and
// comparing a statement with the pending donations (N11).

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const RESULTS = [
  { kind: 'user', id: 'uid1', title: 'Yusuf A', detail: 'person1@example.test' },
  { kind: 'donation', id: '5f0000000000000000000002', title: 'TRX002, ৳1,000', detail: 'verified' },
];

test('the search opens by keyboard, finds and opens', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/search') ? [200, { ok: true, results: RESULTS }] : adminRead(path),
  });
  await openPanel(page);
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  const box = dialog.getByRole('searchbox');
  await expect(box).toBeFocused();
  // One letter only looks through the pages.
  await box.fill('z');
  await expect(dialog.getByRole('link')).toHaveText([/Zikr requests/]);
  await box.fill('yusuf');
  await expect(dialog.getByRole('link')).toHaveText([/Yusuf A/, /TRX002/]);
  expect(calls.filter((c) => c.endsWith('/search'))).toHaveLength(1);
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('link', { name: /TRX002/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/admin\/sadaqah\?id=5f0000000000000000000002$/);
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Search' }).click();
  await box.fill('audit');
  await expect(dialog.getByRole('status')).toHaveText('Enter opens the first one.');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/admin\/audit-log$/);
});

test('the search stays closed over another dialog, and says when it failed', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) => (path.endsWith('/search') ? [500, { ok: false }] : adminRead(path)),
  });
  await openPanel(page);
  await page.goto('/admin/account');
  await page.getByRole('button', { name: 'Change password' }).click();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.getByRole('searchbox').fill('nobody');
  await expect(page.getByRole('alert')).toContainText('Could not load the results');
  await expect(page.getByText('Nothing found.')).toHaveCount(0);
});

test('an Ansar only finds their own pages', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/auth/session')
        ? [200, { ...(servant[1] as object), role: 'ansar', ansarDomain: 'sadaqah' }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog').getByRole('link')).toHaveText([
    /^Home/,
    /^Sadaqah/,
    /^Guide/,
    /^My account/,
  ]);
});

test('the donations are downloaded with the filter on screen, after a question', async ({
  page,
}) => {
  const bodies: (string | null)[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/sadaqah/export') && r.method() === 'POST') bodies.push(r.postData());
  });
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/sadaqah/export')
        ? [200, { ok: true, csv: '\uFEFFDonor\r\nদান\r\n', rows: 1, cut: false }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/sadaqah');
  await page.getByLabel('Filter by status').selectOption('verified');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('phone numbers');
  expect(bodies).toEqual([]);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    ask.getByRole('button', { name: 'Download' }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^bustandeen-donations-\d{4}-\d\d-\d\d\.csv$/);
  expect(await readFile(await file.path(), 'utf8')).toBe('\uFEFFDonor\r\nদান\r\n');
  expect(bodies.map((b) => JSON.parse(b ?? ''))).toEqual([{ status: 'verified' }]);
  await expect(page.getByText('Rows in the file: 1')).toBeVisible();
});

test('a statement marks the pending donations, and is sent nowhere', async ({ page }) => {
  const calls = await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/sadaqah');
  const region = page.getByRole('region', { name: 'Compare with a statement' });
  const choose = (name: string, text: string) =>
    region
      .locator('input[type="file"]')
      .setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });

  await choose('a.pdf', '%PDF-1.4 Trx ID,Amount');
  await expect(region.getByRole('alert')).toContainText('has to be a CSV file');

  await choose('s.csv', 'Date,Trx ID,Amount\n1 Dec,TRX001,৳500.00\n');
  await expect(region.getByRole('status')).toContainText('1 same amount');
  await expect(page.getByText('On the statement, same amount')).toBeVisible();
  await expect(page.getByText('1 Dec | TRX001 | ৳500.00')).toBeVisible();

  // Columns with names nobody could guess: the admin says which.
  await choose('t.csv', 'When,Reference,Sum\n1 Dec,TRX001,400\n');
  await expect(region.getByRole('status')).toHaveText('Choose both columns to compare.');
  await region.getByLabel('Transaction ID column').selectOption('Reference');
  await region.getByLabel('Amount column').selectOption('Sum');
  await expect(page.getByText('On the statement, different amount')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('main').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  await region.getByRole('button', { name: 'Close it' }).click();
  await expect(page.getByText(/^On the statement/)).toHaveCount(0);
  expect(calls.filter((c) => !c.startsWith('GET'))).toEqual([]);
});
