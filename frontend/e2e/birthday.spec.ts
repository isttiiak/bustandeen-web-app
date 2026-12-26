import { expect, test } from '@playwright/test';
import { enterDemo, go } from './characterize.js';

// The demo's person was born on 4 March (utils/birthday.ts, DEMO_BIRTH_DATE).
const ON_THE_DAY = '2027-03-04T14:00:00+06:00';
const DAY_AFTER = '2027-03-05T14:00:00+06:00';

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

test('Home shows the card on the day; the lines stay; turning it off removes the card', async ({
  page,
}) => {
  await enterDemo(page, { as: 'brother', at: ON_THE_DAY });
  await go(page, '/');
  const card = page.getByTestId('birthday-card');
  await card.getByRole('link').click();
  await expect(page.getByText('You are 29 today.')).toBeVisible();

  await page.getByLabel('What am I thankful for from this year?').fill('My family');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved on this device')).toBeVisible();
  await go(page, '/');
  await card.getByRole('link').click();
  await expect(page.getByLabel('What am I thankful for from this year?')).toHaveValue('My family');

  await go(page, '/');
  await card.getByRole('button', { name: 'Turn off this reminder' }).click();
  await expect(card).toHaveCount(0);
  await go(page, '/birthday');
  await page.getByRole('button', { name: 'Turn the reminder back on' }).click();
  await go(page, '/');
  await expect(card).toBeVisible();
});

test('the next day Home has no card, and the page still opens', async ({ page }) => {
  await enterDemo(page, { as: 'sister', at: DAY_AFTER });
  await go(page, '/');
  await expect(page.getByTestId('birthday-card')).toHaveCount(0);
  await go(page, '/birthday');
  await expect(page.getByText('You turned 29.')).toBeVisible();
});
