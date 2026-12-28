import { expect, test, type Page, type Request } from '@playwright/test';
import { adminRead } from './adminData.js';
import { mockAdmin, openMenu, openPanel } from './adminMock.js';

// Admin audit 2026-12-24, PR 9: finding people (E10, E12), lists that keep
// their filters (E11), tables on a phone (E13), a person's emails (E15).

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'parallel' });

/** What was typed to find someone: a header, so no address is in a server log. */
const typed = (r: Request) => decodeURIComponent(r.headers()['x-admin-search'] ?? '');

/** The questions one list was asked, as they left the browser. */
function asked(page: Page, list: string): URLSearchParams[] {
  const questions: URLSearchParams[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (r.method() === 'GET' && url.pathname.endsWith(list)) {
      if (typed(r)) url.searchParams.set('typed', typed(r));
      questions.push(url.searchParams);
    }
  });
  return questions;
}
const box = (page: Page, name: string) => page.getByLabel(name);

test('typing a name asks once, and the old rows stay until the answer', async ({ page }) => {
  let answer = () => {};
  const hold = new Promise<void>((done) => (answer = done));
  await mockAdmin(page, { api: adminRead });
  await page.route('**/api/admin/users?*', async (route) => {
    if (typed(route.request())) await hold;
    await route.fallback();
  });
  await openPanel(page);
  await page.goto('/admin/users');
  const row = page.getByRole('row', { name: /person1@/ });
  await expect(row).toBeVisible();

  const questions = asked(page, '/admin/users');
  await box(page, 'Search name, email or uid…').pressSequentially('amina r', { delay: 30 });
  await expect(page.getByRole('status').filter({ hasText: 'Searching…' })).toBeVisible();
  await expect(row).toBeVisible();
  answer();
  await expect(page.getByText('812 people')).toBeVisible();
  expect(questions.map((q) => q.get('typed'))).toEqual(['amina r']);
});

test('filters reach the server and survive a person, Back and a reload', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/users');
  const questions = asked(page, '/admin/users');
  await page.getByLabel('Country').selectOption('Malaysia');
  await page.getByLabel('Brothers or sisters').selectOption('sister');
  await page.getByLabel('Not seen for').selectOption('60');
  await page.getByLabel('Joined until').fill('2026-12-01');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Page 2 of 33')).toBeVisible();
  await expect
    .poll(() => Object.fromEntries(questions.at(-1) ?? []))
    .toMatchObject({ country: 'Malaysia', gender: 'sister', inactiveDays: '60', page: '2' });
  expect(questions.at(-1)!.get('joinedBefore')).toMatch(/^2026-12-0[12]T/);

  // A name or an email address never goes into the address bar.
  await box(page, 'Search name, email or uid…').fill('person1@example.test');
  await expect.poll(() => questions.at(-1)?.get('typed')).toBe('person1@example.test');
  expect(page.url()).not.toContain('person1');

  const restored = async () => {
    await expect(page.getByLabel('Country')).toHaveValue('Malaysia');
    await expect(page.getByLabel('Not seen for')).toHaveValue('60');
  };
  for (const back of [
    () => page.goBack(),
    () => page.getByRole('link', { name: 'Back to users' }).click(),
  ]) {
    await page.locator('tbody a').first().click();
    await expect(page.getByRole('heading', { name: 'Person 1' })).toBeVisible();
    await back();
    await restored();
    await expect(box(page, 'Search name, email or uid…')).toHaveValue('person1@example.test');
  }
  await page.reload();
  await restored();
  await expect(box(page, 'Search name, email or uid…')).toHaveValue('');

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByLabel('Country')).toHaveValue('');
  await expect(page).toHaveURL(/\/admin\/users$/);
});

test('the other lists keep theirs too', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);

  await page.goto('/admin/sadaqah');
  await page.getByLabel('Filter by status').selectOption('verified');
  await page.reload();
  await expect(page.getByLabel('Filter by status')).toHaveValue('verified');
  await page.getByRole('button', { name: 'Expenses' }).click();
  await page.reload();
  await expect(page.getByText('Hosting')).toBeVisible();

  for (const [path, name] of [
    ['/admin/feedback', 'replied'],
    ['/admin/zikr-requests', 'approved'],
    ['/admin/compose-email', 'archived'],
  ] as const) {
    await page.goto(path);
    const chip = page.getByRole('button', { name, exact: true });
    await chip.click();
    await page.reload();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
  }

  await page.goto('/admin/audit-log');
  await expect(page.getByText('owner@example.test')).toBeVisible();
  const questions = asked(page, '/admin/audit-log');
  await page.getByLabel('Filter by admin email…').pressSequentially('ansar', { delay: 30 });
  await expect.poll(() => questions.map((q) => q.get('typed'))).toEqual(['ansar']);
  await page.getByLabel('Area').selectOption('users');
  await page.reload();
  await expect(page.getByLabel('Area')).toHaveValue('users');
  expect(page.url()).not.toContain('ansar');
});

test('a phone shows every table as cards, without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  for (const [path, label, value] of [
    ['/admin/users', 'Users', 'Last active'],
    ['/admin/sadaqah', 'Submissions', 'Trx ID'],
    ['/admin/sadaqah?tab=analytics', 'Top donors', 'Total'],
    ['/admin/accounts', 'Admin accounts', 'Role'],
    ['/admin/audit-log', 'Audit log', 'Target'],
  ] as const) {
    await page.goto(path);
    const table = page.getByRole('region', { name: label });
    const cell = table.locator(`td[data-label="${value}"]`).first();
    await expect(cell).toBeVisible();
    expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe(
      `"${value}"`
    );
    expect(await table.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole('columnheader', { name: 'Target' })).toBeVisible();
});

test('a person has a timeline, with the emails they were sent', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/users/uid1');
  const list = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem');
  await expect(list).toHaveCount(5);
  await expect(list.nth(1)).toContainText('Custom email');
  await expect(list.nth(1)).toContainText('owner@example.test');
  await expect(list.nth(3)).toContainText('sender not recorded');
  await list.getByRole('link', { name: 'Donated 1,000 BDT' }).click();
  await expect(page).toHaveURL(/\/admin\/sadaqah\?id=5f/);
});

test('a filter shows its new value at once, also on a slow device', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/references');
  // Read in the same breath as the click: the address follows a moment later.
  const show = page.getByRole('combobox', { name: 'Show', exact: true });
  const choose = (value: string) =>
    show.evaluate((el: HTMLSelectElement, to) => {
      el.value = to;
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return el.value;
    }, value);
  expect(await choose('all')).toBe('all');
  await expect(page).toHaveURL(/show=all/);
  expect(await choose('unchecked')).toBe('unchecked');
  await expect(page).toHaveURL(/references$/);

  // The menu opens the list afresh: nothing of the last choice is left.
  await page.goto('/admin/users');
  await page.getByLabel('Country').selectOption('Malaysia');
  await expect(page).toHaveURL(/country=Malaysia/);
  await openMenu(page);
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await expect(page.getByLabel('Country')).toHaveValue('');
});

test('an email address and a user ID are copied with one click', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/users');
  const copied = () => page.evaluate(() => navigator.clipboard.readText());

  const row = page.getByRole('row', { name: /person1@/ });
  await row.getByRole('button', { name: 'Copy the email address' }).click();
  await expect(page.getByText('Copied the email address.')).toBeVisible();
  expect(await copied()).toMatch(/^person1@\S+$/);
  // The row itself is a link to the person; its button is not.
  expect(new URL(page.url()).pathname).toBe('/admin/users');

  await row.getByRole('link', { name: /person1@/ }).click();
  await expect(page).toHaveURL(/\/admin\/users\/[^/]+$/);
  await page.getByRole('button', { name: 'Copy the user ID' }).click();
  await expect(page.getByText('Copied the user ID.')).toBeVisible();
  expect(await copied()).toMatch(/^[\w-]+$/);
});
