import { expect, test, type Page } from '@playwright/test';

// ʿAṣr is on time until sunset (Sahih al-Bukhari 579): Home, Salat and Prayer Times keep it as the current prayer in
// the last 17 minutes too. Dhaka, 2 January 2027: sunset 17:24. The demo log has ʿAṣr unmarked.

const DAY = '2027-01-02T';

async function demoAt(page: Page, hm: string, path?: string) {
  await page.clock.setFixedTime(new Date(`${DAY}${hm}:00+06:00`));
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
  await context.addInitScript(() =>
    localStorage.setItem(
      'bustandeen_location',
      JSON.stringify({ latitude: 23.81, longitude: 90.41, name: 'Dhaka' })
    )
  );
});

const BOTH_ENDS = /^Best until .+, ends at sunset .+$/;
const LATE = /^Best time has passed, still valid until .+$/;

test('Home: both ends, then still ʿAṣr in the last minutes, and not after sunset', async ({
  page,
}) => {
  await demoAt(page, '16:30');
  await expect(page.getByText(BOTH_ENDS)).toBeVisible();
  await expect(page.getByText(/^Forbidden Time/)).toHaveCount(0);

  await demoAt(page, '17:15');
  await expect(page.getByText(LATE)).toBeVisible();
  await expect(page.getByText('Forbidden Time · At Sunset')).toBeVisible();

  await demoAt(page, '17:40');
  await expect(page.getByText(LATE)).toHaveCount(0);
  await expect(page.getByText(BOTH_ENDS)).toHaveCount(0);
});

test('Prayer Times: ʿAṣr stays current until sunset, and the card says it can still be prayed', async ({
  page,
}) => {
  const note = page.getByText(/If you have not prayed today's Asr, pray it now, before sunset/);
  await demoAt(page, '16:30', '/prayer-times');
  await expect(page.getByText(BOTH_ENDS)).toBeVisible();
  await expect(note).toHaveCount(0);

  await demoAt(page, '17:15', '/prayer-times');
  await expect(page.getByText(LATE)).toBeVisible();
  await expect(note.first()).toBeVisible();
  for (const [name, href] of [
    ['Bukhārī 579', 'https://sunnah.com/bukhari:579'],
    ['Muslim 622', 'https://sunnah.com/muslim:622'],
  ] as const)
    await expect(page.getByRole('link', { name }).first()).toHaveAttribute('href', href);

  await demoAt(page, '17:40', '/prayer-times');
  await expect(note).toHaveCount(0);
});

test('Salat: ʿAṣr is "now" in the last minutes, and "window closed" only after sunset', async ({
  page,
}) => {
  const asr = page.getByRole('group', { name: 'Asr' }).locator('xpath=..');
  await demoAt(page, '17:15', '/salat');
  await expect(asr.getByText('now', { exact: true })).toBeVisible();
  await expect(asr.getByText('window closed')).toHaveCount(0);

  await demoAt(page, '17:40', '/salat');
  await expect(asr.getByText('window closed')).toBeVisible();
});
