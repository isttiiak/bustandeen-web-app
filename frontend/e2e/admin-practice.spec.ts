import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockAdmin, openMenu, openPanel } from './adminMock.js';

// N16: practice mode is the real panel with a made-up server in the page.

/** Everything the page asks for that is not one of its own files. */
const watch = (page: Page) => {
  const asked: string[] = [];
  page.on('request', (r) => {
    const url = new URL(r.url());
    const own = url.hostname === 'localhost' && !url.pathname.startsWith('/api/');
    if (!own && url.protocol.startsWith('http')) asked.push(`${r.method()} ${r.url()}`);
  });
  return asked;
};

test('a donation is handled without one request, and starting over brings it back', async ({
  page,
}) => {
  const asked = watch(page);
  await page.goto('/admin/practice/sadaqah');
  await expect(page.getByText('Nothing is saved or sent.')).toBeVisible();
  await expect(page.getByText(/^3 waiting, the oldest/)).toBeVisible();
  await page.getByRole('link', { name: /Donation of ৳1,500/ }).click();
  await expect(page).toHaveURL(/\/admin\/practice\/sadaqah\/admin\/sadaqah/);
  await expect(page.getByText('Practice Donor').first()).toBeVisible();
  await expect(page.getByText('Could not load')).toHaveCount(0);
  await page.getByRole('button', { name: 'Verify', exact: true }).first().click();
  await expect(page.locator('textarea')).toHaveValue(/Practice Donor/);
  await page.getByRole('button', { name: 'Send verification email' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Verify', exact: true })).toHaveCount(2);

  await page.getByRole('link', { name: 'Start over' }).click();
  await expect(page.getByText(/^3 waiting, the oldest/)).toBeVisible();
  expect(asked).toEqual([]);
});

test('every page of the general area works and nothing leaves the tab', async ({ page }) => {
  const asked = watch(page);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  for (const [path, text] of [
    ['', 'Zikr request: A zikr without a source'],
    ['/zikr-requests', 'Possible duplicate'],
    ['/feedback', 'Practice Writer'],
    ['/references', /references checked by hand/],
    ['/broadcast', 'A practice banner'],
    ['/moon-sighting', /No records yet/],
    ['/guide', 'When you are not sure'],
  ] as const) {
    await page.goto(`/admin/practice/general/admin${path}`);
    await expect(page.getByText(text).first()).toBeVisible();
    await expect(page.getByText('Could not load')).toHaveCount(0);
  }
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  // No account to open and none to leave.
  await openMenu(page);
  await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
  await page.goto('/admin/practice/general/admin/account');
  await expect(page).toHaveURL(/\/general\/admin$/);
  expect(asked).toEqual([]);
  expect(problems).toEqual([]);
});

test('practice leaves the real sign-in alone, and the guide leads to it', async ({ page }) => {
  const calls = await mockAdmin(page);
  await openPanel(page);
  await openMenu(page);
  await page.getByRole('link', { name: 'Guide' }).click();
  const link = page.getByRole('link', { name: 'Practise Sadaqah' });
  await expect(link).toHaveAttribute('target', '_blank');
  const before = calls.length;
  await page.goto((await link.getAttribute('href')) ?? '');
  await expect(page.getByText('you@practice.example').first()).toBeAttached();
  expect(calls.length).toBe(before);
  await page.getByRole('link', { name: 'Leave practice' }).click();
  await expect(page.getByRole('heading', { name: 'Admin overview' })).toBeVisible();
  await expect(page.getByText('Nothing is saved or sent.')).toHaveCount(0);
});
