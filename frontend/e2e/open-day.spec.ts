import { expect, test, type Page } from '@playwright/test';

// The end of Ramadan before Shawwāl is announced (utils/openDay.ts): the day after the 29th fast is "the 30th fast or
// Eid", on every screen, until the record arrives. Records are test fixtures, not real committee decisions. Device in
// Asia/Dhaka, so BD: Ramadan 1448 from 9 February 2027, its 30th day is Wednesday 10 March.

const rec = (hijriMonth: number, startDate: string) => ({
  id: `fixture-bd-${hijriMonth}`,
  country: 'BD',
  hijriYear: 1448,
  hijriMonth,
  startDate,
  effectiveFrom: startDate,
  offset: -1,
  note: 'Test fixture',
});
const RAMADAN = rec(9, '2027-02-09');
const NOTE = 'Today is the 30th fast or Eid. Follow your local moon announcement.';

let records: object[];
test.beforeEach(async ({ context }) => {
  records = [RAMADAN];
  await context.route('**/api/calendar/moon-sighting', (route) =>
    route.fulfill({ json: { ok: true, records } })
  );
  await context.route(
    (url) => url.hostname !== 'localhost' && !url.pathname.startsWith('/api/calendar/'),
    (route) => route.abort()
  );
  await context.addInitScript(() => {
    localStorage.setItem('bustandeen_home_sections_off', '[]');
  });
});

async function open(page: Page, at: string, path: string) {
  await page.clock.setFixedTime(new Date(at));
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await go(page, path);
}
const go = (page: Page, path: string) =>
  page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);

const MORNING = '2027-03-10T10:00:00+06:00';

test('Home and Fasting: both dates, no Eid and no "fasting is haram"', async ({ page }) => {
  await open(page, MORNING, '/');
  await expect(page.getByRole('link', { name: '30 Ramaḍān or 1 Shawwāl 1448 AH' })).toBeVisible();
  await expect(page.getByTestId('home-fasting-open-day')).toContainText(NOTE);
  await expect(page.locator('main')).not.toContainText('Eid al-Fiṭr');
  await expect(page.locator('main')).not.toContainText(/Next sunnah fast: Thursday/);

  await go(page, '/fasting');
  await expect(page.getByTestId('fasting-open-day')).toContainText(NOTE);
  await expect(page.getByRole('button', { name: /I fasted/ })).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('ḥarām');
});

test('Ramadan: the 30th can be logged, and an open page follows the announcement', async ({
  page,
}) => {
  await open(page, MORNING, '/ramadan');
  await expect(page.getByRole('heading', { name: 'Possible day 30' })).toBeVisible();
  await expect(page.getByTestId('ramadan-open-day')).toHaveText(NOTE);
  await expect(page.getByRole('button', { name: 'I fasted today' })).toBeVisible();

  // The record arrives while the page stays open.
  records = [RAMADAN, rec(10, '2027-03-11')];
  await page.clock.setFixedTime(new Date('2027-03-10T10:10:00+06:00'));
  await page.evaluate(() => {
    window.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('heading', { name: /^Day 30/ })).toBeVisible();
  await expect(page.getByTestId('ramadan-open-day')).toHaveCount(0);
});

test('Ramadan: on the 29th the month has 29 or 30 days, and no suhoor is counted down to after iftar', async ({
  page,
}) => {
  await open(page, '2027-03-09T10:00:00+06:00', '/ramadan');
  await expect(page.getByRole('heading', { name: /^Day 29 of 29 or 30$/ })).toBeVisible();
  await expect(page.getByTestId('ramadan-possible-30')).toBeVisible();

  await page.clock.setFixedTime(new Date('2027-03-09T20:00:00+06:00'));
  await page.reload();
  await open(page, '2027-03-09T20:00:00+06:00', '/ramadan');
  await expect(page.getByRole('heading', { name: /^Day 29/ })).toBeVisible();
  await expect(page.getByText('Suhoor in')).toHaveCount(0);
});

test('Calendar: the Eid is expected, and both days are named', async ({ page }) => {
  await open(page, MORNING, '/library/calendar');
  await expect(page.getByTestId('calendar-open-day')).toHaveText(NOTE);
  await expect(page.getByTestId('calendar-today-events')).toContainText('Eid al-Fiṭr (expected)');
  await expect(page.getByTestId('calendar-day')).toContainText('30 Ramaḍān or 1 Shawwāl 1448 AH');

  await open(page, '2027-03-11T10:00:00+06:00', '/library/calendar');
  await expect(page.getByTestId('calendar-open-day')).toContainText('Today may be Eid al-Fiṭr');
});

test('Once Shawwāl is entered, Eid is Eid', async ({ page }) => {
  records = [RAMADAN, rec(10, '2027-03-10')];
  await open(page, MORNING, '/fasting');
  await expect(page.locator('main')).toContainText('Today is Eid al-Fiṭr');
  await go(page, '/library/calendar');
  await expect(page.getByTestId('calendar-today-events')).toContainText('Eid al-Fiṭr');
  await expect(page.getByTestId('calendar-today-events')).not.toContainText('expected');
});
