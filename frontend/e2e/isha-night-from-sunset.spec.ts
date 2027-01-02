import { expect, test, type Page } from '@playwright/test';

// The night is counted from sunset to Fajr (owner, 2027-01-02): ʿIshāʾ is better before its middle and valid until
// Fajr, and Tahajjud opens with its last third. Dhaka, the night of 2 January 2027: middle 23:22, last third 01:21.

async function demoAt(page: Page, iso: string, path?: string) {
  await page.clock.setFixedTime(new Date(iso));
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  if (path)
    await page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
}

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

const live = (page: Page, latitude: number, longitude: number, method?: string) =>
  page.addInitScript(
    ([lat, lng, m]) => {
      localStorage.setItem(
        'bustandeen_location',
        JSON.stringify({ latitude: lat, longitude: lng, name: 'Place' })
      );
      if (m) localStorage.setItem('bustandeen_calc_method', m as string);
    },
    [latitude, longitude, method] as const
  );

const BEFORE = /^Better before 11.2\d/;
const LATE = /^Better earlier, still valid until 0?5.2\d/;

for (const path of [undefined, '/prayer-times'])
  test(`${path ?? 'Home'}: better before the middle, then until Fajr`, async ({ page }) => {
    await live(page, 23.8103, 90.4125);
    await demoAt(page, '2027-01-02T23:15:00+06:00', path);
    await expect(page.getByText(BEFORE)).toBeVisible();
    await demoAt(page, '2027-01-02T23:30:00+06:00', path);
    await expect(page.getByText(LATE)).toBeVisible();
    await expect(page.getByText(BEFORE)).toHaveCount(0);
  });

test('Home: Tahajjud opens with the last third, at 1:21', async ({ page }) => {
  await live(page, 23.8103, 90.4125);
  await demoAt(page, '2027-01-03T01:15:00+06:00');
  await expect(page.getByText(LATE)).toBeVisible();
  await expect(page.getByText(/^Tahajjud time/i)).toHaveCount(0);
  await demoAt(page, '2027-01-03T01:25:00+06:00');
  await expect(page.getByText(/^Tahajjud time/i)).toBeVisible();
});

test('Salat: the label names the time, not "midnight"', async ({ page }) => {
  await live(page, 23.8103, 90.4125);
  const isha = page.getByRole('group', { name: 'Isha' }).locator('xpath=..');
  await demoAt(page, '2027-01-02T23:15:00+06:00', '/salat');
  await expect(isha.getByText('(better before)')).toBeVisible();
  await expect(isha.getByText(/^better before 11/)).toHaveCount(0);
  await demoAt(page, '2027-01-02T23:30:00+06:00', '/salat');
  await expect(isha.getByText(/^better before 11.2\d/)).toBeVisible();
  await expect(isha.getByText('(better before)')).toHaveCount(0); // said once
});

// London, 20 June 2026, 18°: sunset 21:21, last third 23:48, ʿIshāʾ 01:02, Fajr 01:02 or a little later.
test('far north in summer: no Tahajjud while it is still Maghrib', async ({ page }) => {
  await live(page, 51.5074, -0.1278, 'MuslimWorldLeague');
  await demoAt(page, '2026-06-21T00:10:00+01:00');
  await expect(page.getByText(/^Maghrib$/).first()).toBeVisible();
  await expect(page.getByText(/^Tahajjud time/i)).toHaveCount(0);
  await expect(page.getByText(/^Better (before|earlier)/)).toHaveCount(0);
});
