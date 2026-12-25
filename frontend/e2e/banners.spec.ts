import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { adminRead } from './adminData.js';
import { mockAdmin, openPanel } from './adminMock.js';

// Admin audit 2026-12-24, N8: a banner with dates, Bangla, a link and a
// country, as it is written and as visitors get it. The device's zone is
// Asia/Dhaka (playwright.config.ts), so its country is BD.

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const banner = (id: string, extra = {}) => ({ id, title: `Title ${id}`, body: 'Body', ...extra });

async function visit(page: Page, banners: object[], language = 'en') {
  const urls: string[] = [];
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    urls.push(url.pathname + url.search);
    return route.fulfill({
      json: url.pathname.endsWith('/announcements/active')
        ? { ok: true, announcements: banners }
        : { ok: true },
    });
  });
  await page.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
  await page.addInitScript((l) => localStorage.setItem('bustandeen_lang', l), language);
  await page.goto('/app-shell.html');
  return urls;
}

test('a visitor sees the last banner that is for them, and the country stays here', async ({
  page,
}) => {
  const urls = await visit(page, [
    banner('uk', { country: 'GB' }),
    banner('bd', { country: 'BD', link: '/calendar' }),
    banner('all'),
  ]);
  await expect(page.getByText('Title bd')).toBeVisible();
  await expect(page.getByText('Title uk')).toHaveCount(0);
  await expect(page.getByText('Title all')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Learn more' })).toHaveAttribute('href', '/calendar');
  expect(urls.filter((u) => u.includes('announcements'))).toEqual(['/api/announcements/active']);

  // Closed for good, it stays away; the one for everyone does not take its place.
  await page.getByRole('button', { name: 'See details' }).click();
  await page.getByRole('button', { name: 'Close permanently' }).click();
  await page.reload();
  await expect.poll(() => urls.filter((u) => u.includes('announcements')).length).toBe(2);
  await expect(page.getByText(/^Title/)).toHaveCount(0);
});

test('a Bangla reader gets the Bangla text; another site opens in a new tab', async ({ page }) => {
  await visit(
    page,
    [banner('a', { titleBn: 'রমাদানের সময়', bodyBn: 'বিস্তারিত', link: 'https://example.test/x' })],
    'bn'
  );
  await expect(page.getByText('রমাদানের সময়')).toBeVisible();
  const link = page.getByRole('link', { name: 'আরও জানুন' });
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
});

test('an admin schedules a banner for one country, in two languages', async ({ page }) => {
  await mockAdmin(page, { api: (path, m) => (m === 'GET' ? adminRead(path) : undefined) });
  await openPanel(page);
  await page.goto('/admin/broadcast');
  await page.getByLabel('Banner title').fill('Eid hours');
  await page.getByLabel('Banner details').fill('Details');
  await page.getByLabel('Title in Bangla').fill('ঈদের সময়');
  await page.getByLabel('Link').fill('http://example.test');
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await expect(page.getByText('Write both the Bangla title')).toBeVisible();
  await expect(page.getByText('Start with https://')).toBeVisible();
  await page.getByLabel('Details in Bangla').fill('বিস্তারিত');
  await page.getByLabel('Link').fill('/calendar');
  await page.getByLabel('Who sees it').selectOption('Bangladesh');
  await page.getByLabel(/^Starts/).fill('2099-01-01T10:00');
  await page.getByLabel(/^Ends/).fill('2099-01-03T10:00');
  const preview = page.getByRole('region', { name: 'Preview' });
  await preview.getByRole('button', { name: 'In Bangla' }).click();
  await expect(preview.getByText('ঈদের সময়')).toBeVisible();
  await expect
    .poll(async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id))
    .toEqual([]);
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/announcements')),
    page.getByRole('button', { name: 'Schedule' }).click(),
  ]);
  expect(request.postDataJSON()).toEqual({
    title: 'Eid hours',
    body: 'Details',
    titleBn: 'ঈদের সময়',
    bodyBn: 'বিস্তারিত',
    link: '/calendar',
    country: 'BD',
    startsAt: '2099-01-01T04:00:00.000Z',
    expiresAt: '2099-01-03T04:00:00.000Z',
  });
});

test('a banner that waits can be corrected, with its dates', async ({ page }) => {
  const waiting = {
    _id: 'w1',
    title: 'Later',
    body: 'Body',
    country: 'BD',
    active: true,
    createdBy: 'owner@example.test',
    createdAt: '2026-12-20T10:00:00.000Z',
    startsAt: '2099-01-01T04:00:00.000Z',
  };
  await mockAdmin(page, {
    api: (path, method) =>
      path.endsWith('/announcements') && method === 'GET'
        ? [200, { ok: true, announcements: [waiting] }]
        : undefined,
  });
  await openPanel(page);
  await page.goto('/admin/broadcast');
  await expect(page.getByText('Starts later')).toBeVisible();
  await expect(page.getByText(/for Bangladesh, starts/)).toBeVisible();
  await page.getByRole('button', { name: 'Edit' }).click();
  await expect(page.getByLabel(/^Starts/)).toHaveValue('2099-01-01T10:00');
  await expect(page.getByLabel('Who sees it')).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByLabel('Banner title')).toHaveValue('');
});
