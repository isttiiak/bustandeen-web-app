import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// Audit T2.6: the Arabic is the bundled Tanzil text, so the reader shows it
// with alquran.cloud unreachable, and a surah opened once reads offline.
// Every non-localhost request is aborted, as in the other specs.

// Expected text comes from the bundled file itself, never typed here.
const ikhlas = JSON.parse(
  readFileSync(new URL('../public/quran/uthmani/112.json', import.meta.url), 'utf8')
) as { ayahs: string[]; bismillah: string };
const firstAyah = `${ikhlas.bismillah} ${ikhlas.ayahs[0]}`;

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

async function enterDemo(page: Page, sign = 'Demo Mode') {
  await page.goto('/demo/brother');
  await expect(page.getByText(sign).first()).toBeVisible();
}

async function go(page: Page, path: string) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
  await expect(page).toHaveURL(new RegExp(`${path.replace('?', '\\?')}$`));
}

test('the reader shows the Tanzil Arabic without alquran.cloud, credited', async ({ page }) => {
  await enterDemo(page);
  await go(page, '/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tanzil' })).toHaveAttribute(
    'href',
    'https://tanzil.net'
  );
});

test('a surah opened once reads with no network', async ({ page, context }) => {
  test.setTimeout(60_000);
  // Let the service worker take control first: demo mode lives in memory, so
  // it has to be entered after the last full page load.
  await page.goto('/');
  // A cold install precaches the app shell; slow under parallel load.
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state), {
      timeout: 30_000,
    })
    .toBe('activated');
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await enterDemo(page);

  await go(page, '/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => caches.has('quran-uthmani'))).toBe(true);

  // Offline: leave and reopen the surah; its file now comes from the cache.
  await context.setOffline(true);
  await go(page, '/zikr');
  await go(page, '/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
  expect(await page.evaluate(async () => (await fetch('/quran/uthmani/112.json')).ok)).toBe(true);
  await context.setOffline(false);
});

test('a guest reads a surah without signing in, and is not asked to (U9)', async ({ page }) => {
  await page.goto('/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
  // v5.201.0: no "reading as a guest" line; sign-in is asked only on saving.
  await expect(page.getByText(/reading as a guest/)).toHaveCount(0);
  await expect(page.getByTestId('preview-gate')).toHaveCount(0);
  // The bookmark shows, and a tap asks to sign in instead of saving (U10).
  await page.getByRole('button', { name: 'Bookmark this ayah' }).click();
  await expect(page.getByRole('heading', { name: 'Keep your Quran journey' })).toBeVisible();
});

test('the surah list is /quran/read, and the old /quran/browse still opens it', async ({
  page,
}) => {
  await page.goto('/quran/browse');
  await expect(page).toHaveURL(/\/quran\/read$/);
  await expect(page.getByLabel('Search surahs')).toBeVisible();
  // A surah keeps its own link under the same path.
  await page.goto('/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
});

test('a translation from Quran Foundation: chosen in settings, credited, kept on the device', async ({
  page,
  context,
}) => {
  // Our server's answer. Made-up lines: the real text may not be in this repository.
  let asked = 0;
  await context.route('**/api/quran/translation?**', (route) => {
    asked += 1;
    expect(new URL(route.request().url()).search).toBe('?id=213&surah=112');
    return route.fulfill({
      json: { ok: true, ayat: ['লাইন এক [১]', 'লাইন দুই', 'লাইন তিন', 'লাইন চার'] },
    });
  });
  await enterDemo(page);
  await go(page, '/quran/read/112');
  await expect(page.getByText(firstAyah, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Quran settings' }).click();
  await page.locator('#q-tr1').selectOption('qf.213');
  await expect(page.getByText(/They belong to the notes in his tafsir/)).toBeVisible();
  await page.getByRole('button', { name: 'Close settings' }).click();

  await expect(page.getByText('লাইন এক [১]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Translation: Quran Foundation' })).toHaveAttribute(
    'href',
    'https://quran.com'
  );

  // The next visit within a day is served from the device.
  await go(page, '/zikr');
  await go(page, '/quran/read/112');
  await expect(page.getByText('লাইন এক [১]')).toBeVisible();
  expect(asked).toBe(1);
});

test('a slow translation does not hold up the Arabic, and comes in without moving the reader', async ({
  page,
  context,
}) => {
  let answer = () => {};
  const asked = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await context.route('**/api/quran/translation?**', async (route) => {
    await asked;
    await route.fulfill({
      json: { ok: true, ayat: Array.from({ length: 286 }, (_, i) => `লাইন ${i + 1}`) },
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem('bustandeen_quran_translations', JSON.stringify(['qf.161']));
    localStorage.setItem('bustandeen_quran_view', 'list');
  });
  await enterDemo(page);
  await go(page, '/quran/read/2?start=255');
  const row = page.locator('[data-ayah="2:254"]');
  await expect(row).toBeInViewport();
  await expect(page.getByText('লাইন 255', { exact: true })).toHaveCount(0);
  const top = (await row.boundingBox())?.y ?? 0;

  answer();
  await expect(page.getByText('লাইন 255', { exact: true })).toBeVisible();
  // Less than a line of text: on a slow machine the Arabic font, which comes after the first
  // measure, moves the row by up to 9 pixels. The 254 rows above grow by thousands.
  await expect
    .poll(async () => Math.abs(((await row.boundingBox())?.y ?? 999) - top))
    .toBeLessThan(24);
});

test("the tafsir goes with the app's language until the reader chooses one", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bustandeen_lang', 'bn'));
  await enterDemo(page, 'ডেমো');
  await go(page, '/quran/read/112');
  await page
    .getByRole('button', { name: /তাফসীর পড়ুন/ })
    .first()
    .click();
  const edition = page.getByRole('combobox', { name: 'তাফসীর সংস্করণ' });
  await expect(edition).toHaveValue('166');

  await edition.selectOption('165');
  await go(page, '/zikr');
  await go(page, '/quran/read/112');
  await page
    .getByRole('button', { name: /তাফসীর পড়ুন/ })
    .first()
    .click();
  await expect(edition).toHaveValue('165');
});
