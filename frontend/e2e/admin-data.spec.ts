import { expect, test, type Page } from '@playwright/test';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel, type Reply } from './adminMock.js';

// Admin audit 2026-12-24, PR 4: what the panel shows and sends is correct.

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'parallel' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The JSON sent by the next write to a path ending in `end`. */
const sent = async (page: Page, end: string, act: () => Promise<unknown>) => {
  const request = page.waitForRequest(
    (r) => r.method() !== 'GET' && r.method() !== 'OPTIONS' && r.url().endsWith(end)
  );
  await act();
  return (await request).postDataJSON() as Record<string, unknown>;
};

const session = (displayName: string | null): Reply => [
  200,
  { ok: true, email: 'ansar@example.test', displayName, role: 'ansar', ansarDomain: 'general' },
];
const CHECKS = '/references/checks';
const select = (page: Page) =>
  page
    .getByRole('main')
    .getByRole('combobox', { name: /^Manual check for/ })
    .first();

test('a reference check needs a name, and a scholar needs their own', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path) => (path.endsWith('/auth/session') ? session(null) : adminRead(path)),
  });
  await openPanel(page);
  await page.goto('/admin/references');
  await select(page).selectOption('source-verified');
  const name = page.getByRole('textbox', { name: /^Checked by/ });
  await expect(name).toBeFocused();
  await expect(page.getByText('Enter your name first. Nothing was saved.')).toBeVisible();
  expect(calls.filter((c) => c.startsWith('PUT'))).toEqual([]);
  await name.fill('Example Ansar');
  expect(
    await sent(page, CHECKS, () => select(page).selectOption('source-verified'))
  ).toMatchObject({ status: 'source-verified', by: 'Example Ansar' });

  await select(page).selectOption('scholar-confirmed');
  const scholar = page.getByRole('textbox', { name: /^Name of the scholar/ });
  await expect(scholar).toHaveValue('');
  await button(page, 'Save').click();
  await expect(page.getByText("Enter the scholar's name. Nothing was saved.")).toBeVisible();
  expect(calls.filter((c) => c.startsWith('PUT'))).toHaveLength(1);
  await scholar.fill('Example Scholar');
  // Public at once in the scholar's name, so it is read back first.
  await button(page, 'Save').click();
  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('Example Scholar confirmed');
  await ask.getByRole('button', { name: 'Cancel' }).click();
  await expect(scholar).toHaveValue('Example Scholar');
  expect(calls.filter((c) => c.startsWith('PUT'))).toHaveLength(1);
  await button(page, 'Save').click();
  expect(
    await sent(page, CHECKS, () => ask.getByRole('button', { name: 'Confirmed by them' }).click())
  ).toMatchObject({
    status: 'scholar-confirmed',
    by: 'Example Scholar',
  });
});

test("the admin's name is filled in, and a note keeps who checked and when", async ({ page }) => {
  let checks: object = {};
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/auth/session')
        ? session('Example Ansar')
        : path.endsWith(CHECKS)
          ? [200, { ok: true, checks }]
          : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/references');
  await expect(page.getByRole('textbox', { name: /^Checked by/ })).toHaveValue('Example Ansar');
  const { refId } = await sent(page, CHECKS, () => select(page).selectOption('source-verified'));
  checks = {
    [String(refId)]: {
      status: 'source-verified',
      by: 'Someone Else',
      date: '2026-11-01',
      savedBy: 'other@example.test',
    },
  };
  await page.reload();
  await page.getByRole('combobox', { name: 'Show', exact: true }).selectOption('source-verified');
  await expect(page.getByText(/last saved by other@example\.test/)).toBeVisible();
  const note = page.getByRole('textbox', { name: /^Note for/ });
  await note.fill('Second edition');
  expect(await sent(page, CHECKS, () => note.blur())).toEqual({
    refId,
    status: 'source-verified',
    by: 'Someone Else',
    date: '2026-11-01',
    note: 'Second edition',
  });
});

test('approving a zikr points at every missing field', async ({ page }) => {
  const calls = await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/zikr-requests');
  await button(page, 'Review & approve').first().click();
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  await field('Meaning').fill('');
  await field('Source link').fill('example.test/page');
  await button(page, 'Add to library & notify').click();
  await expect(field('Meaning')).toBeFocused();
  // Not under the sticky header.
  const header = await page.getByRole('banner').boundingBox();
  const meaning = await field('Meaning').boundingBox();
  expect(meaning!.y).toBeGreaterThan(header!.y + header!.height);
  await expect(page.getByText('Enter the meaning.')).toBeVisible();
  await expect(page.getByText('Enter a full link that starts with https://')).toBeVisible();
  expect(calls.filter((c) => c.startsWith('POST'))).toEqual([]);
  await field('Meaning').fill('Glory be to Allah');
  await expect(page.getByText('Enter the meaning.')).toHaveCount(0);
  await field('Source link').fill('https://example.test/page');
  expect(
    await sent(page, '/approve', () => button(page, 'Add to library & notify').click())
  ).toMatchObject({
    meaning: 'Glory be to Allah',
    category: 'uncategorized',
    emailBody: 'Body text',
  });
});

test('approving refreshes the library, and Edit opens the text as it is now', async ({ page }) => {
  const item = {
    _id: 'l1',
    name: 'Library item',
    arabic: 'سبحان الله',
    meaning: 'Old meaning',
    source: 'Example source',
    sourceUrl: 'https://example.test/source',
    category: 'tasbih',
  };
  await mockAdmin(page, {
    api: (path, method) => {
      if (path.endsWith('/library')) return [200, { ok: true, items: [{ ...item }] }];
      if (method === 'POST') return [200, { ok: true, emailSent: true }];
      return adminRead(path);
    },
  });
  await openPanel(page);
  await page.goto('/admin/zikr-requests');
  await expect(page.getByText('Old meaning')).toBeVisible();
  item.meaning = 'New meaning';
  await button(page, 'Review & approve').first().click();
  await expect(page.getByRole('textbox', { name: /^Email to the requester/ })).toHaveValue(
    'Body text'
  );
  await button(page, 'Add to library & notify').click();
  await expect(page.getByText('New meaning')).toBeVisible();
  await button(page, 'Cancel').click();
  await button(page, 'Edit').click();
  await expect(page.getByRole('textbox', { name: 'Meaning', exact: true })).toHaveValue(
    'New meaning'
  );
});

test('feedback: every message can be reached, the longest waiting first', async ({ page }) => {
  let total = 51;
  const asked: string[] = [];
  await mockAdmin(page, {
    api: (path, method) => {
      if (method !== 'GET') total = 50;
      if (!path.endsWith('/admin/feedback')) return adminRead(path);
      const [, body] = adminRead(path) as [number, { messages: object[] }];
      return [200, { ...body, messages: body.messages.slice(0, 1), total }];
    },
  });
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.pathname.endsWith('/admin/feedback') && r.method() === 'GET')
      asked.push(`${url.searchParams.get('sort')} ${url.searchParams.get('page')}`);
  });
  await openPanel(page);
  await page.goto('/admin/feedback');
  await expect(page.getByText('51 messages')).toBeVisible();
  await button(page, 'Next').click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  // The only message of page 2 is dealt with: back to page 1.
  await button(page, 'Archive').click();
  await expect(page.getByText('50 messages')).toBeVisible();
  await expect.poll(() => asked.at(-1)).toBe('oldest 1');
  await button(page, 'replied').click();
  await expect.poll(() => asked.at(-1)).toBe('newest 1');
});

test('the user list is right after disabling someone', async ({ page }) => {
  let disabled = false;
  await mockAdmin(page, {
    api: (path, method) => {
      if (method === 'POST') disabled = true;
      const reply = adminRead(path) as [number, { users?: object[]; user?: object }] | undefined;
      if (reply && path.endsWith('/admin/users'))
        return [200, { ...reply[1], users: [{ ...reply[1].users?.[1], disabled }] }];
      if (reply?.[1].user) return [200, { user: { ...reply[1].user, disabled } }];
      return reply;
    },
  });
  await openPanel(page);
  await openMenu(page);
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  const row = page.getByRole('row', { name: /person1@/ });
  await expect(row).toBeVisible();
  await expect(row).not.toContainText(/disabled/i);
  await row.click();
  await button(page, 'Disable account').click();
  await button(page, 'Confirm disable').click();
  await expect(button(page, 'Re-enable account')).toBeVisible();
  await page.goBack();
  await expect(row).toContainText(/disabled/i);
});

test('a banner can have an end, and not one in the past', async ({ page }) => {
  const calls = await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/broadcast');
  await page.getByRole('textbox', { name: 'Banner title' }).fill('Title');
  await page.getByRole('textbox', { name: 'Banner details' }).fill('Details');
  const ends = page.getByLabel(/^Ends/);
  await ends.fill('2020-01-01T10:00');
  await button(page, 'Publish').click();
  await expect(page.getByText('The end must be in the future.')).toBeVisible();
  expect(calls.filter((c) => c.startsWith('POST'))).toEqual([]);
  await ends.fill('2099-01-01T10:00');
  const body = await sent(page, '/announcements', () => button(page, 'Publish').click());
  expect(body['expiresAt']).toMatch(/^(2098-12-31|2099-01-01)T.*Z$/);
});

test('the fields of a new email have their own names', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/compose-email');
  await button(page, 'Custom recipient').click();
  for (const name of ['To', 'Subject', 'Message'])
    await expect(page.getByRole('textbox', { name, exact: true })).toBeVisible();
  await openMenu(page);
  await expect(page.getByRole('link', { name: 'Compose email' })).toBeVisible();
});
