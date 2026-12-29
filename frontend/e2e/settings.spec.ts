import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The main Settings page (v5.247.0): a short list, small pages behind it, useful without an
// account, old links kept, shortcuts into each part's own settings, and discreet names.

test.use({ viewport: { width: 375, height: 812 }, colorScheme: 'dark' });

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

const PLACE = JSON.stringify({ latitude: 23.81, longitude: 90.41, name: 'Dhaka' });
const keep = (page: Page, items: Record<string, string>) =>
  page.addInitScript((all) => {
    for (const [k, v] of Object.entries(all))
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
  }, items);

async function demo(page: Page, as: 'brother' | 'sister', path: string) {
  await page.goto(`/demo/${as}`);
  // The demo banner names itself in the active language.
  await expect(page.getByText(/Demo Mode|ডেমো মোড/).first()).toBeVisible();
  await go(page, path);
}
/** In-app navigation: a full page load would end demo mode. */
const go = (page: Page, path: string) =>
  page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, path);

const row = (page: Page, name: RegExp) => page.locator('main').getByRole('link', { name });

const smallTargets = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main a[href], main button')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const inline = getComputedStyle(el).display === 'inline';
        return r.width > 0 && !inline && (r.width < 43.5 || r.height < 43.5);
      })
      .map((el) => el.outerHTML.slice(0, 120))
  );

test('a guest can use Settings: one quiet sign-in link, and the choices last', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.getByTestId('preview-gate')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create free account' })).toHaveCount(0);
  // Nothing that needs an account is offered
  for (const name of [
    /Backup/,
    /Fresh start/,
    /Delete data/,
    /welcome setup/,
    /Zikr library/,
    /^Fasting/,
    /^Rayhanah/,
  ])
    await expect(row(page, name)).toHaveCount(0);

  await row(page, /Theme, font/).click();
  await page.getByRole('radio', { name: /^Light/ }).click();
  await page.getByRole('button', { name: /^Back: / }).click();
  await expect(row(page, /Theme, font/)).toContainText('Light');
  await page.reload();
  await expect(row(page, /Theme, font/)).toContainText('Light');

  await page.locator('main').getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('bustandeen_redirect'))).toBe(
    '/settings'
  );
});

test('a page that needs an account gives a guest the reason, not a lock', async ({ page }) => {
  await page.goto('/settings/backup');
  await expect(page.getByTestId('preview-gate')).toBeVisible();
});

test('the location is changed and cleared in Settings', async ({ page }) => {
  await keep(page, { bustandeen_location: PLACE });
  await page.goto('/settings');
  await expect(row(page, /Prayer times location/)).toContainText('Dhaka');
  await row(page, /Prayer times location/).click();
  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await page.getByRole('combobox').fill('Sylhet');
  await page
    .getByRole('option', { name: /Sylhet/ })
    .first()
    .click();
  await expect(page.getByText('Location updated')).toBeVisible();
  await page.getByRole('button', { name: /^Back: / }).click();
  await expect(row(page, /Prayer times location/)).toContainText('Sylhet');
  await row(page, /Prayer times location/).click();
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem('bustandeen_location'))).toBeNull();
  await page.getByRole('button', { name: /^Back: / }).click();
  await expect(row(page, /Prayer times location/)).toContainText('Not set');
});

test('a day start without a location points to it', async ({ page }) => {
  await page.goto('/settings/dates');
  await page.locator('main').getByRole('link', { name: 'Prayer times location' }).click();
  await expect(page).toHaveURL(/\/settings\/location$/);
});

test('old links open the right page and part', async ({ page }) => {
  await demo(page, 'brother', '/settings#delete-account');
  await expect(page).toHaveURL(/\/settings\/erase#delete-account$/);
  await expect(page.getByRole('button', { name: 'Delete account', exact: true })).toBeInViewport();
  await go(page, '/');
  await go(page, '/settings#nudge-history');
  await expect(page).toHaveURL(/\/settings\/erase#nudge-history$/);
  await expect(page.getByRole('button', { name: 'Delete: Nudge history' })).toBeInViewport();
  await go(page, '/settings#zikr-lib-0123456789abcdef01234567');
  await expect(page).toHaveURL(/\/settings\/zikr-library#zikr-lib-0123456789abcdef01234567$/);
  await go(page, '/settings/nothing-here');
  await expect(page).toHaveURL(/\/settings$/);
});

for (const [tile, path, dialog] of [
  ['Prayer times', '/prayer-times', /Prayer time settings/],
  ['Salat', '/salat', /Prayer Tracker settings/],
  ['Quran', '/quran', /Quran settings/],
  ['Zikr', '/zikr', /Zikr settings/],
  ['Fasting', '/fasting', /Fasting settings/],
  ['Calendar', '/library/calendar', /Calendar settings/],
  ['Rayhanah', '/cycle', /Rayhanah settings/],
] as const) {
  test(`the ${tile} shortcut opens its settings, once`, async ({ page }) => {
    await demo(page, 'sister', '/settings');
    await page.locator('main').getByRole('link', { name: tile, exact: true }).click();
    await expect(page.getByRole('dialog', { name: dialog })).toBeVisible();
    // The address is tidied, so Back or a reload does not open them again.
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}

test("a guest's zikr settings leave out what needs an account", async ({ page }) => {
  await page.goto('/settings');
  await page.locator('main').getByRole('link', { name: 'Zikr', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: 'Zikr settings' });
  await expect(drawer.getByRole('switch', { name: 'Tasbih mode' })).toBeAttached();
  await expect(drawer.getByText('Edit my zikr list')).toHaveCount(0);
  await expect(drawer.getByTestId('fresh-start')).toHaveCount(0);
});

test('Musafir is opened from Settings, never switched there', async ({ page }) => {
  await demo(page, 'brother', '/settings');
  await expect(page.getByRole('switch', { name: /travel|musafir/i })).toHaveCount(0);
  await row(page, /Musafir \(travel\)/).click();
  await expect(page).toHaveURL(/\/musafir$/);
  await expect(page.getByText('Musafir is off')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('bustandeen_musafir'))).toBeNull();
});

for (const lang of ['en', 'bn'] as const) {
  test(`discreet mode: no page of Settings names Rayhanah (${lang})`, async ({ page }) => {
    await keep(page, { bustandeen_discreet_mode: '1', bustandeen_lang: lang });
    await demo(page, 'sister', '/settings');
    const main = page.locator('main');
    await expect(main.getByText(lang === 'en' ? 'Wellness' : 'সুস্থতা')).toBeVisible();
    for (const path of ['', '/backup', '/erase']) {
      await go(page, `/settings${path}`);
      await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
      if (path === '/erase')
        await main.getByRole('button', { name: lang === 'en' ? 'Wellness' : 'সুস্থতা' }).click();
      for (const b of await main.locator('button[aria-expanded=false]').all())
        if (path === '/backup') await b.click();
      await expect(main).not.toContainText(/Rayhanah|রায়হানাহ/);
    }
  });
}

for (const width of [320, 375, 1280])
  for (const lang of ['en', 'bn'] as const) {
    test(`every page fits at ${width} (${lang}), with full tap targets on a phone`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 800 });
      await keep(page, { bustandeen_lang: lang, bustandeen_location: PLACE });
      await demo(page, 'sister', '/settings');
      for (const p of [
        '',
        '/location',
        '/look',
        '/home',
        '/dates',
        '/backup',
        '/fresh-start',
        '/erase',
      ]) {
        await go(page, `/settings${p}`);
        await expect(page.locator('main').getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForTimeout(400);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
          p
        ).toBeLessThanOrEqual(0);
        // global.css gives buttons 44px on phones; a mouse has the usual 40.
        if (width < 640) expect(await smallTargets(page), p).toEqual([]);
      }
    });
  }

for (const scheme of ['dark', 'light'] as const) {
  test(`axe: a guest's list, and a delete row opened (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    const violations = async () =>
      (await new AxeBuilder({ page }).include('main').analyze()).violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`
      );
    await page.goto('/settings');
    await expect(row(page, /Theme, font/)).toBeVisible();
    await expect.poll(violations).toEqual([]);
    await demo(page, 'sister', '/settings/erase');
    await page.getByRole('button', { name: 'Fasting', exact: true }).click();
    await page.getByRole('button', { name: 'Delete: Qaḍā only' }).click();
    await expect.poll(violations).toEqual([]);
  });
}

test('a wide screen has the rail: the open page is marked, and one click changes it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await demo(page, 'sister', '/settings');
  const rail = page.getByRole('navigation', { name: 'Settings' });
  await expect(rail.getByRole('link', { name: 'Everyday' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await rail.getByRole('link', { name: 'Theme, font and comfort' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Theme, font and comfort' })
  ).toBeVisible();
  await expect(rail.locator('[aria-current=page]')).toHaveText('Theme, font and comfort');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const violations = (await new AxeBuilder({ page }).include('main').analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`
  );
  expect(violations).toEqual([]);
  // A phone keeps the list, without the rail.
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(rail).toBeHidden();
});

for (const lang of ['en', 'bn'] as const) {
  test(`discreet mode: her own pages use the neutral name too (${lang})`, async ({ page }) => {
    const wellness = lang === 'en' ? /Wellness/ : /সুস্থতা/;
    await keep(page, { bustandeen_discreet_mode: '1', bustandeen_lang: lang });
    for (const path of ['/cycle', '/cycle/analytics']) {
      await demo(page, 'sister', path);
      await expect(page.getByRole('heading', { level: 1, name: wellness })).toBeAttached();
      await expect(page.locator('main')).not.toContainText(/Rayhanah|রায়হানাহ/);
      await page
        .getByRole('button', { name: lang === 'en' ? 'Settings' : 'সেটিংস', exact: true })
        .click();
      const sheet = page.getByRole('dialog', { name: wellness });
      await expect(sheet.getByRole('heading', { level: 2 })).toHaveText(wellness);
      // Only the switch that explains discreet mode says what it hides.
      const others = await sheet
        .locator('label, h2, h3')
        .filter({ hasNotText: lang === 'en' ? 'Discreet mode' : 'সংযত মোড' })
        .allTextContents();
      expect(others.join(' ')).not.toMatch(/Rayhanah|রায়হানাহ/);
    }
  });
}

for (const [path, sheetName] of [
  ['/salat', /Prayer Tracker settings/i],
  ['/quran', /Quran settings/i],
] as const) {
  test(`a guest is offered no reset or delete in the settings of ${path}`, async ({ page }) => {
    await keep(page, { bustandeen_location: PLACE });
    await page.goto(`${path}?settings=1`);
    const sheet = page.getByRole('dialog', { name: sheetName });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByText(/Fresh start|Reset progress/)).toHaveCount(0);
    await expect(sheet.locator('a[href="/settings/erase"]')).toHaveCount(0);
  });
}

for (const width of [320, 360, 375])
  for (const lang of ['en', 'bn'] as const) {
    test(`Quick sections shows every name in full at ${width} (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await keep(page, { bustandeen_lang: lang });
      await demo(page, 'sister', '/settings/home');
      const rows = page.locator('main li[data-section]');
      await expect(rows.first()).toBeVisible();
      const cut = await rows.evaluateAll((all) =>
        all
          .flatMap((li) => [li, ...li.querySelectorAll('span')])
          .filter(
            (el) => el.textContent && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1
          )
          .map((el) => el.textContent)
      );
      expect(cut).toEqual([]);
    });
  }
