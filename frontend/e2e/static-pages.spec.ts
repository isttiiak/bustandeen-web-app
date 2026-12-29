import { expect, test, type Page } from '@playwright/test';

// Audit PERF-01: the prerendered landing and SEO pages load a tiny static
// entry, never the app (main-*.js, Firebase, framer-motion). Signed-in
// visitors of `/` still get the app at once.

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

/** Every script the page requests, by file name. */
function scripts(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'script') seen.push(new URL(r.url()).pathname);
  });
  return seen;
}
const appChunks = (seen: string[]) =>
  seen.filter((s) => /\/assets\/(main|firebase|motion)-/.test(s));

test('a signed-out visitor of / gets the static landing, without the app', async ({ page }) => {
  const seen = scripts(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // The landing opens the app's own Home, no account and no demo buttons.
  await expect(page.getByRole('link', { name: 'Open the app' }).first()).toHaveAttribute(
    'href',
    '/home'
  );
  await expect(page.locator('a[href^="/demo/"]')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(seen.some((s) => s.includes('/assets/static-'))).toBe(true);
  expect(appChunks(seen)).toEqual([]);
});

test('the footer of the prerendered landing names the version, not "vdev"', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/v\d+\.\d+\.\d+/);
  expect(html).not.toContain('vdev');
});

test('the Bangla landing, and the language links remember the choice', async ({ page }) => {
  // Vercel serves /bn from dist/bn/index.html; `vite preview` only does that
  // for /bn/, so answer the clean URL the way Vercel does.
  await page.route(/\/bn$/, (route) =>
    route.fulfill({ path: 'dist/bn/index.html', contentType: 'text/html' })
  );
  await page.goto('/');
  // A globe, no language name (2026-10-15)
  await expect(page.locator('header').first()).not.toContainText('বাংলা');
  await page.getByRole('link', { name: 'বাংলায় দেখুন' }).click();
  await expect(page).toHaveURL(/\/bn\/?$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  expect(await page.evaluate(() => localStorage.getItem('bustandeen_lang'))).toBe('bn');

  // Coming back to / later sends a Bangla visitor straight to /bn.
  await page.goto('/');
  await expect(page).toHaveURL(/\/bn\/?$/);

  await page.getByRole('link', { name: 'Switch to English' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => localStorage.getItem('bustandeen_lang'))).toBe('en');
});

test('the app opened from the Bangla landing is in Bangla', async ({ page }) => {
  await page.goto('/bn/');
  await page.getByRole('link', { name: 'অ্যাপ খুলুন' }).first().click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
  await expect(page.getByRole('heading', { name: 'কুরআন পড়ুন' })).toBeVisible();
});

test('the installed app opens on Home for a guest, not on the landing', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { get: () => true })
  );
  await page.goto('/');
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByTestId('guest-home')).toBeVisible();
});

test('a signed-in visitor of / gets the app', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bustandeen_idToken', 'e2e-placeholder'));
  const seen = scripts(page);
  await page.goto('/');
  await expect.poll(() => seen.some((s) => /\/assets\/main-/.test(s))).toBe(true);
  await expect(page.locator('[data-prerendered-landing]')).toBeHidden();
});

test('a static SEO page loads no React at all', async ({ page }) => {
  const seen = scripts(page);
  // `vite preview` maps only the trailing-slash form to the folder's page.
  await page.goto('/duas/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(seen.filter((s) => /react-vendor|router-/.test(s))).toEqual([]);
  expect(appChunks(seen)).toEqual([]);
});

test('an interactive SEO page works without the app', async ({ page }) => {
  const seen = scripts(page);
  await page.goto('/hijri-date-converter/');
  const date = page.locator('input[type="date"]');
  await date.fill('2027-02-28');
  await expect(page.getByText(/1448/).first()).toBeVisible();
  await date.fill('2025-03-01');
  await expect(page.getByText(/1446/).first()).toBeVisible();
  expect(appChunks(seen)).toEqual([]);
});
