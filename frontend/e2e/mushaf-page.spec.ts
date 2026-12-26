import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

// The Page view as pages of the muṣḥaf (v5.233.0). Quran Foundation's pages and fonts may not be
// in this repository: the codes here are made up, and one of the site's own fonts stands in.

const assets = join(import.meta.dirname, '../dist/assets');
const FONT = readFileSync(
  join(
    assets,
    readdirSync(assets).find((f) => f.endsWith('.woff2'))!
  )
);

const ayah = (surah: number, n: number) => ({
  parts: [{ surah, ayah: n, begins: true, words: ['ﱁ', 'ﱂ', 'ﱃ'] }],
});
const basmala = { basmala: ['ﱁ', 'ﱂ', 'ﱃ', 'ﱄ'] };
const PAGES: Record<number, object[]> = {
  603: [{ surah: 109 }, basmala, ...[1, 2, 3, 4, 5, 6].map((n) => ayah(109, n))],
  604: [
    ...[112, 113, 114].flatMap((surah) => [
      { surah },
      basmala,
      ...Array.from({ length: { 112: 4, 113: 5, 114: 6 }[surah]! }, (_, i) => ayah(surah, i + 1)),
    ]),
  ],
};
/** Where each page begins: only the last two matter here. */
const STARTS = Array.from({ length: 604 }, (_, i) =>
  i === 603 ? [112, 1] : i === 602 ? [109, 1] : [1, 1]
);

let fonts: string[];
let fontStatus: number;

async function serve(context: BrowserContext) {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
  await context.route('**/api/quran/mushaf/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/index')) {
      return route.fulfill({ json: { ok: true, starts: STARTS } });
    }
    const page = Number(url.searchParams.get('page'));
    if (url.pathname.endsWith('/font')) {
      fonts.push(`${url.searchParams.get('font')} ${page}`);
      return fontStatus === 200
        ? route.fulfill({ body: FONT, contentType: 'font/woff2' })
        : route.fulfill({ status: fontStatus, json: { ok: false } });
    }
    return route.fulfill({ json: { ok: true, page, lines: PAGES[page] } });
  });
}
test.beforeEach(async ({ context }) => {
  fonts = [];
  fontStatus = 200;
  await serve(context);
});

async function openPageHere(page: Page, surah: number) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, `/quran/read/${surah}`);
}
async function openPage(page: Page, surah: number) {
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await openPageHere(page, surah);
  await page.getByRole('button', { name: 'Page', exact: true }).click();
}
const mushaf = (page: Page) => page.getByRole('button', { name: 'Muṣḥaf', exact: true }).click();
const region = (page: Page) => page.getByRole('region', { name: 'Page', exact: true });
const sheetOf = (page: Page, n: number) => page.locator(`[data-page="${n}"]`);

test('it opens as our text, and the muṣḥaf is one tap away and remembered', async ({ page }) => {
  await openPage(page, 112);
  await expect(page.getByRole('button', { name: 'Text', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(fonts).toEqual([]);
  await mushaf(page);
  await expect(sheetOf(page, 604)).toBeVisible();
  await expect(page.getByText('Page 604')).toBeVisible();
  await expect(page.getByText('Muṣḥaf pages and fonts: Quran Foundation')).toBeVisible();
  // Its own font, and that of page 1 for the basmala
  expect([...fonts].sort()).toEqual(['tajwid 1', 'tajwid 604']);
  expect(await page.evaluate(() => localStorage.getItem('bustandeen_quran_page_look'))).toBe(
    'mushaf'
  );
});

test('without its font no code is on screen; our text is offered instead', async ({ page }) => {
  fontStatus = 503;
  await openPage(page, 112);
  await mushaf(page);
  await expect(page.getByRole('alert').getByText(/could not be loaded/)).toBeVisible();
  await expect(region(page)).not.toContainText('ﱁ');
  // The next try asks again.
  fontStatus = 200;
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(sheetOf(page, 604)).toBeVisible();
  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(sheetOf(page, 604)).toHaveCount(0);
  await expect(region(page).locator('[data-ayah="112:0"]')).toBeVisible();
});

test('every code on the page is drawn in the font of its own page', async ({ page }) => {
  await openPage(page, 112);
  await mushaf(page);
  await expect(sheetOf(page, 604)).toBeVisible();
  const families = await region(page).evaluate((el) => {
    const found = new Set<string>();
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      if (/[\uFB50-\uFDFF]/.test(walk.currentNode.nodeValue ?? '')) {
        found.add(getComputedStyle(walk.currentNode.parentElement!).fontFamily);
      }
    }
    return [...found].sort();
  });
  expect(families).toEqual(['mushaf-tajwid-1', 'mushaf-tajwid-604']);
});

test('an āyah: a tap shows its buttons; the keyboard and a screen reader get our text', async ({
  page,
}) => {
  await openPage(page, 112);
  await mushaf(page);
  const drawn = sheetOf(page, 604).locator('[data-ayah="112:1"]').first();
  await drawn.click();
  await expect(page.getByRole('button', { name: 'Recite this ayah' })).toBeVisible();
  await drawn.click();
  await expect(page.getByRole('button', { name: 'Recite this ayah' })).toHaveCount(0);

  const text = JSON.parse(
    readFileSync(join(import.meta.dirname, '../public/quran/uthmani/112.json'), 'utf8')
  ) as { ayahs: string[] };
  const button = page.getByRole('button', { name: text.ayahs[1], exact: false });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Recite this ayah' })).toBeVisible();
  // The drawings are hidden from it.
  await expect(sheetOf(page, 604).locator('[data-ayah]:not([aria-hidden="true"])')).toHaveCount(0);
});

test('colours: a switch, the font’s own palettes, and a key that is there only with them', async ({
  page,
}) => {
  await openPage(page, 112);
  await mushaf(page);
  const palette = () =>
    sheetOf(page, 604)
      .locator('[data-ayah]')
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue('font-palette'));
  await page.evaluate(() => (document.documentElement.dataset.theme = 'bustandeen'));
  await expect.poll(palette).toBe('--mushaf-dark');
  await page.getByRole('button', { name: 'Colour key' }).click();
  const key = page.getByRole('dialog', { name: 'Tajwid colours' });
  await expect(key.getByRole('listitem')).toHaveCount(8);
  await page.keyboard.press('Escape');
  await expect(key).toHaveCount(0);

  // The header went away on the way down to the key; scrolling up brings it back.
  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, -400);
  const asked = fonts.length;
  await page.getByRole('switch', { name: 'Tajwid colours' }).click();
  await expect.poll(palette).toBe('--mushaf-dark-plain');
  await expect(page.getByRole('button', { name: 'Colour key' })).toHaveCount(0);
  await page.evaluate(() => (document.documentElement.dataset.theme = 'bustandeen-light'));
  await expect.poll(palette).toBe('--mushaf-light-plain');
  // One file holds them all.
  expect(fonts.length).toBe(asked);
});

test('reading on: the next surah becomes the place, and nothing jumps back', async ({ page }) => {
  await openPage(page, 112);
  await mushaf(page);
  await expect(sheetOf(page, 604)).toBeVisible();
  const down = (await sheetOf(page, 604).locator('[data-ayah="113:2"]').first().boundingBox())!.y;
  await page.mouse.move(200, 500);
  await page.mouse.wheel(0, down - 200);
  await expect(page).toHaveURL(/\/quran\/read\/113/);
  await expect(page.getByText(/of 5$/)).toBeVisible();
  await expect(sheetOf(page, 604)).toBeVisible();
  expect(await region(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
});

test('the page before is added above, and what was on screen stays there', async ({ page }) => {
  await openPage(page, 112);
  await mushaf(page);
  const first = sheetOf(page, 604).locator('[data-ayah="112:0"]').first();
  const before = (await first.boundingBox())!.y;
  await page.getByRole('button', { name: 'Page 603' }).click();
  await expect(sheetOf(page, 603)).toBeAttached();
  await expect.poll(async () => Math.abs((await first.boundingBox())!.y - before)).toBeLessThan(80);
  await expect(page.getByRole('button', { name: 'Page 602' })).toBeAttached();
  // The place has not moved either.
  await expect(page.getByText('1 of 4')).toBeAttached();
  await expect(page).toHaveURL(/\/quran\/read\/112/);
});

test('an opened page also opens without internet', async ({ page, context }) => {
  await page.goto('/demo/brother');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await openPage(page, 109); // as text
  await expect(region(page).locator('[data-ayah="109:0"]')).toBeVisible();
  await openPageHere(page, 112);
  await mushaf(page);
  await expect(sheetOf(page, 604)).toBeVisible();
  // Both fonts are kept once they have been read to the end.
  await expect
    .poll(() =>
      page.evaluate(async () => (await (await caches.open('mushaf-fonts')).keys()).length)
    )
    .toBe(2);

  await context.unroute('**/api/quran/mushaf/**');
  await context.route('**/api/quran/mushaf/**', (route) => route.abort());
  await context.setOffline(true);
  // A new visit: nothing is left in memory.
  await page.reload();
  await openPageHere(page, 112);
  await expect(sheetOf(page, 604)).toBeVisible();
  await expect(sheetOf(page, 604).locator('[data-ayah]').first()).toHaveText('ﱁ');

  // One that was never opened: our text is one tap away.
  await openPageHere(page, 109);
  await expect(page.getByRole('alert').getByText(/could not be loaded/)).toBeVisible();
  await page.getByRole('button', { name: 'Read as text' }).click();
  await expect(region(page).locator('[data-ayah="109:0"]')).toBeVisible();

  // A surah whose text is not here either: not the pages of another one under its name.
  await mushaf(page);
  await openPageHere(page, 112);
  await expect(sheetOf(page, 604)).toBeVisible();
  await openPageHere(page, 36);
  await expect(region(page).getByRole('alert')).toBeVisible();
  await expect(page.locator('[data-page]')).toHaveCount(0);
});
