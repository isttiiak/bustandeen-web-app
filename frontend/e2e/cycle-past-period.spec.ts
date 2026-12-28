import { expect, test, type Page } from '@playwright/test';
import { enterDemo, go, outbox } from './characterize';

// "Log a past period": the two dates, and before or after which prayer it started and stopped.
// The demo sister follows the majority. Offline, so the exact request can be read.

const WORDS = {
  en: {
    open: 'Log a past period',
    add: 'Add to my history',
    forgotten: "I don't remember",
    note: 'Then the whole day counts as excused.',
    started: 'Started',
    ended: 'Ended',
  },
  bn: {
    open: 'আগের মাসিক যোগ করুন',
    add: 'আমার ইতিহাসে যোগ করুন',
    forgotten: 'মনে নেই',
    note: 'তাহলে পুরো দিনটি ছাড়ের দিন হিসেবে ধরা হবে।',
    started: 'শুরু হয়েছে',
    ended: 'শেষ হয়েছে',
  },
} as const;

async function openDialog(page: Page, lang: 'en' | 'bn') {
  const w = WORDS[lang];
  await enterDemo(page, { as: 'sister', lang });
  await go(page, '/cycle/analytics');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: w.open }).click();
  const dialog = page.getByRole('dialog', { name: w.open });
  return {
    dialog,
    add: dialog.getByRole('button', { name: w.add }),
    start: dialog.getByRole('group', { name: w.started, exact: true }),
    end: dialog.getByRole('group', { name: w.ended, exact: true }),
  };
}

const sentBody = async (page: Page) =>
  (JSON.parse(await outbox(page)) as { sync: Array<{ url: string; body: object }> }).sync.find(
    (op) => op.url === '/api/cycle/logs'
  )?.body;

for (const lang of ['en', 'bn'] as const) {
  test(`${lang}: both answers are asked, needed and sent`, async ({ page }) => {
    const { dialog, add, start, end } = await openDialog(page, lang);
    await start.locator('#past-start').fill('2026-07-01');
    await end.locator('#past-end').fill('2026-07-06');
    await expect(add).toBeDisabled();
    await start.getByTestId('moment-asr').click();
    await start.getByTestId('started-prayed-no').click();
    await start.getByTestId('started-enough-yes').click();
    await expect(add).toBeDisabled();
    await end.getByTestId('moment-dhuhr').click();
    await end.getByTestId('ended-enough-no').click();
    await add.click();
    await expect(dialog).toBeHidden();
    expect(await sentBody(page)).toEqual({
      startDate: '2026-07-01',
      endDate: '2026-07-06',
      type: 'hayd',
      startMark: { slot: 'asr', prayed: false, enough: true },
      endMark: { slot: 'dhuhr', enough: false },
      today: '2026-10-15',
    });
  });

  test(`${lang}: "I don't remember" says what it means and sends no mark`, async ({ page }) => {
    const { dialog, add, start, end } = await openDialog(page, lang);
    const w = WORDS[lang];
    await start.locator('#past-start').fill('2026-07-01');
    await end.locator('#past-end').fill('2026-07-06');
    await start.getByRole('radio', { name: w.forgotten }).click();
    await expect(start.getByText(w.note)).toBeVisible();
    await expect(add).toBeDisabled();
    await end.getByRole('radio', { name: w.forgotten }).click();
    await add.click();
    await expect(dialog).toBeHidden();
    expect(await sentBody(page)).toEqual({
      startDate: '2026-07-01',
      endDate: '2026-07-06',
      type: 'hayd',
      today: '2026-10-15',
    });
  });
}

test('another date clears the answer of that day only', async ({ page }) => {
  const { add, start, end } = await openDialog(page, 'en');
  await start.locator('#past-start').fill('2026-07-01');
  await end.locator('#past-end').fill('2026-07-06');
  await start.getByTestId('moment-morning').click();
  await end.getByTestId('moment-forgotten').click();
  await expect(add).toBeEnabled();
  await end.locator('#past-end').fill('2026-07-07');
  await expect(add).toBeDisabled();
  await expect(end.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(start.getByTestId('moment-morning')).toBeChecked();
});
