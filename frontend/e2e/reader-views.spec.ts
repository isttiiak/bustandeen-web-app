import { expect, test, type Page } from '@playwright/test';

// The reader's three views (v5.208.0) share one reading: the place, what was
// counted and the notes. Every non-localhost request is aborted, as elsewhere.

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

async function read(page: Page, surah: number) {
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await go(page, `/quran/read/${surah}`);
}

async function go(page: Page, path: string) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);
}

const view = (page: Page, name: 'One āyah' | 'List' | 'Page') =>
  page.getByRole('button', { name, exact: true }).click();

test('List: the place is kept, scrolling counts, and the surah ends with the next one', async ({
  page,
}) => {
  await read(page, 112);
  await page.getByRole('button', { name: 'Next ayah' }).click();
  await view(page, 'List');
  await expect(page.getByText('2 of 4')).toBeVisible();
  const list = page.getByRole('region', { name: 'List' });
  await expect(list.locator('[data-ayah]')).toHaveCount(4);
  await list.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect(page.getByText(/^You have read/)).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: /Next surah/ }).click();
  await expect(page).toHaveURL(/\/quran\/read\/113/);
  await expect(page.getByText('1 of 5')).toBeVisible();
});

test('Page: flows on into the next surah, which becomes the place', async ({ page }) => {
  await read(page, 112);
  await view(page, 'Page');
  const text = page.getByRole('region', { name: 'Page' });
  await expect(text.locator('[data-ayah="113:0"]')).toBeAttached();
  await expect(page.getByRole('button', { name: /Next surah/ })).toHaveCount(0);
  await text.evaluate((el) => {
    const next = el.querySelector('[data-ayah="113:2"]');
    el.scrollBy(0, (next?.getBoundingClientRect().top ?? 0) - 150);
  });
  await expect(page).toHaveURL(/\/quran\/read\/113/);
  // An āyah's buttons come and go with a tap.
  const ayah = text.locator('[data-ayah="113:2"]');
  await ayah.click();
  await expect(page.getByRole('button', { name: 'Recite this ayah' })).toBeVisible();
  await ayah.click();
  await expect(page.getByRole('button', { name: 'Recite this ayah' })).toHaveCount(0);
});

test('a note is written in the reader and found in the Saved tab', async ({ page }) => {
  await read(page, 112);
  await view(page, 'List');
  await page.getByRole('button', { name: /^Write a note.*āyah 2$/ }).click();
  const sheet = page.getByRole('dialog', { name: /My note/ });
  await sheet.getByRole('textbox').fill('He is enough');
  await sheet.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByRole('button', { name: /^Open your note.*āyah 2$/ })).toBeVisible();
  await go(page, '/quran/bookmarks');
  await page.getByRole('button', { name: /^Notes/ }).click();
  await expect(page.getByText('He is enough')).toBeVisible();
});

// An iPhone has no native fullscreen for a page: the card itself has to cover the screen.
test('fullscreen covers a small phone without the browser helping, and has no zoom buttons', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
    localStorage.setItem('bustandeen_reader_zoom', '1.4');
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/quran/read/112');
  const zoomIn = page.getByRole('button', { name: 'Zoom in' });
  await expect(page.getByRole('button', { name: 'Fullscreen' })).toBeVisible();
  await expect(zoomIn).toHaveCount(0);
  await page.getByRole('button', { name: 'Fullscreen' }).click();
  const exit = page.getByRole('button', { name: 'Exit fullscreen' });
  const card = exit.locator('xpath=ancestor::div[contains(@class,"fixed")]');
  expect(await card.boundingBox()).toEqual({ x: 0, y: 0, width: 375, height: 667 });
  await expect(zoomIn).toHaveCount(0);
  // Nothing of the page behind is on top of it.
  expect(await page.evaluate(() => !!document.elementFromPoint(40, 20)?.closest('nav'))).toBe(
    false
  );
  await exit.click();
  await expect(card).toHaveCount(0);

  // A wide screen keeps the buttons and the saved size.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(zoomIn).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset zoom' })).toHaveText('140%');
});

test('Quran settings: the reading view comes right after the daily goal', async ({ page }) => {
  await page.goto('/quran/read/112');
  await page.getByRole('button', { name: 'Quran settings' }).click();
  const text = await page.getByRole('dialog', { name: 'Quran settings' }).innerText();
  const at = ['Daily Quran goal', 'Reading view', 'Reciter'].map((s) => text.indexOf(s));
  expect(at.every((n) => n >= 0)).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
});
