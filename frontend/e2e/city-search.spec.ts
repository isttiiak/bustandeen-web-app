import { expect, test, type Page } from '@playwright/test';

// The on-device city search: suggestions while typing, spelling mistakes, and
// Bangla names (v5.238.0). Prayer times are open to guests, so no demo needed.

const outside: string[] = [];

test.beforeEach(async ({ context }) => {
  outside.length = 0;
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => {
      outside.push(route.request().url());
      return route.abort();
    }
  );
});

async function open(page: Page, lang: 'en' | 'bn') {
  await page.addInitScript((l) => localStorage.setItem('bustandeen_lang', l), lang);
  await page.goto('/prayer-times');
  return page.getByRole('combobox');
}
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('bustandeen_location') ?? 'null'));

test('suggests while typing, and saves the town that is tapped', async ({ page }) => {
  const box = await open(page, 'en');
  await box.pressSequentially('kuri');
  await page.getByRole('option', { name: 'Kurigram, Bangladesh' }).click();
  await expect(page.getByText('Kurigram, Bangladesh')).toBeVisible();
  expect(await saved(page)).toEqual({
    latitude: 25.812,
    longitude: 89.643,
    name: 'Kurigram, Bangladesh',
  });
  expect(outside.filter((u) => /openstreetmap/.test(u))).toEqual([]);
});

test('a spelling mistake is offered, never chosen by itself', async ({ page }) => {
  const box = await open(page, 'en');
  await box.fill('Kurigarm');
  await expect(page.getByText('Did you mean:')).toBeVisible();
  await box.press('Enter');
  await expect(page.getByRole('option', { name: 'Kurigram, Bangladesh' })).toBeVisible();
  expect(await saved(page)).toBeNull();
  await box.press('ArrowDown');
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await box.press('Enter');
  expect((await saved(page)).name).toBe('Kurigram, Bangladesh');
});

test('Escape closes the list, and typing sends nothing with OpenStreetMap chosen', async ({
  page,
}) => {
  const box = await open(page, 'en');
  await page.getByRole('radio', { name: /OpenStreetMap/ }).click();
  await box.pressSequentially('comil');
  await expect(page.getByRole('option', { name: 'Cumilla, Bangladesh' })).toBeVisible();
  expect(outside.filter((u) => /openstreetmap/.test(u))).toEqual([]);
  await box.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
});

test('Bangla: found by its Bangla name and shown in Bangla', async ({ page }) => {
  const box = await open(page, 'bn');
  await box.fill('কুড়ি');
  await page.getByRole('option', { name: 'কুড়িগ্রাম, বাংলাদেশ' }).click();
  await expect(page.getByText('কুড়িগ্রাম, বাংলাদেশ')).toBeVisible();
  // Saved in English, so a change of language never rewrites it.
  expect((await saved(page)).name).toBe('Kurigram, Bangladesh');
});

test('a place saved under an old name stays, and has its Bangla name', async ({ page }) => {
  const old = { latitude: 22.705, longitude: 90.37, name: 'Barisāl, Bangladesh' };
  await page.addInitScript(
    (l) => localStorage.setItem('bustandeen_location', JSON.stringify(l)),
    old
  );
  await page.addInitScript(() => localStorage.setItem('bustandeen_lang', 'bn'));
  await page.goto('/prayer-times');
  await expect(page.getByText('বরিশাল, বাংলাদেশ')).toBeVisible();
  expect(await saved(page)).toEqual(old);
});
