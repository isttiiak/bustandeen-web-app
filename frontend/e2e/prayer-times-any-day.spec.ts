import { expect, test, type Page } from '@playwright/test';

// Prayer Times lists any day: a day back, a day on, or one from the calendar (owner, 2027-01-02).
// Dhaka, demo mode's method: Maghrib 05:26 PM on 2 January 2027, 05:27 on the 3rd; Fajr 05:21 AM on both.

async function prayerTimesAt(page: Page, iso: string) {
  await page.addInitScript(() =>
    localStorage.setItem(
      'bustandeen_location',
      JSON.stringify({ latitude: 23.8103, longitude: 90.4125, name: 'Dhaka, Bangladesh' })
    )
  );
  await page.clock.setFixedTime(new Date(iso));
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await page.evaluate(() => {
    window.history.pushState({}, '', '/prayer-times');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(nav(page)).toBeVisible();
}
const nav = (page: Page) => page.getByTestId('prayer-day-nav');
const list = (page: Page) => page.getByTestId('prayer-timeline');
const fast = (page: Page) => page.getByTestId('prayer-day-fast');

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

test('a day back, a day on, and back to today', async ({ page }) => {
  await prayerTimesAt(page, '2027-01-02T14:00:00+06:00');
  await expect(nav(page)).toContainText('Today');
  await expect(list(page)).toContainText('05:26 PM');
  await expect(list(page).getByText('Current', { exact: true })).toBeVisible();

  await nav(page).getByRole('button', { name: 'Next day' }).click();
  await expect(nav(page)).toContainText('Sun, Jan 3, 2027');
  await expect(nav(page)).toContainText('1448');
  await expect(list(page)).toContainText('05:27 PM');
  await expect(fast(page)).toContainText('Suhoor ends 05:21 AM');
  await expect(fast(page)).toContainText('Iftar (Maghrib) 05:27 PM');
  // Nothing of another day is current or next, and the clock above stays on now.
  await expect(list(page).getByText(/^(Current|Next|now)$/)).toHaveCount(0);
  await expect(page.getByText('Saturday, January 2, 2027')).toBeVisible();

  await nav(page).getByRole('button', { name: 'Back to today' }).click();
  await expect(nav(page)).toContainText('Today');
  await expect(fast(page)).toHaveCount(0);

  await nav(page).getByRole('button', { name: 'Previous day' }).click();
  await expect(nav(page)).toContainText('Fri, Jan 1, 2027');
  await nav(page).getByRole('button', { name: 'Next day' }).click();
  await expect(nav(page)).toContainText('Today');
});

test('any day from the calendar; a half-typed year changes nothing', async ({ page }) => {
  await prayerTimesAt(page, '2027-01-02T14:00:00+06:00');
  const picker = nav(page).getByLabel('Pick any day from the calendar');
  await picker.fill('0002-06-21');
  await expect(nav(page)).toContainText('Today');
  await picker.fill('2027-06-21');
  await expect(nav(page)).toContainText('Mon, Jun 21, 2027');
  await expect(list(page)).toContainText(/03:4\d AM/);
  await picker.fill('2027-01-02');
  await expect(nav(page)).toContainText('Today');
});

test('before Fajr, today still lists the night that is ending and yesterday lists its own', async ({
  page,
}) => {
  await prayerTimesAt(page, '2027-01-03T03:00:00+06:00');
  await expect(list(page).getByText('Current', { exact: true })).toBeVisible();
  await nav(page).getByRole('button', { name: 'Previous day' }).click();
  await expect(nav(page)).toContainText('Sat, Jan 2, 2027');
  await expect(list(page)).toContainText('05:26 PM');
  await expect(list(page)).toContainText('window → 05:21 AM');
});

test("after Isha begins, this morning's Fajr is not called next", async ({ page }) => {
  await prayerTimesAt(page, '2027-01-02T19:33:00+06:00');
  await expect(list(page).getByText('Current', { exact: true })).toBeVisible();
  await expect(list(page).getByText('Next', { exact: true })).toHaveCount(0);
});

test('before Fajr, the coming Fajr is next', async ({ page }) => {
  await prayerTimesAt(page, '2027-01-03T03:00:00+06:00');
  await expect(list(page).getByText('Next', { exact: true })).toHaveCount(1);
});
