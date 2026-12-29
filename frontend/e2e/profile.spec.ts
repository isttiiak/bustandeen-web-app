import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Profile (v5.251.0): one picture picker with 35 drawn avatars, fields in three cards, and a
// save bar that shows only while something is not saved.

test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

async function profile(page: Page, lang: 'en' | 'bn' = 'en') {
  await page.addInitScript((l) => {
    localStorage.setItem('bustandeen_lang', l);
    localStorage.setItem('bustandeen_analytics_consent', 'denied');
  }, lang);
  await page.goto('/demo/brother');
  await expect(page.getByText(/Demo Mode|ডেমো মোড/).first()).toBeVisible();
  await page.evaluate(() => {
    window.history.pushState({}, '', '/profile');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.locator('#profile-display-name')).toHaveValue('Abdullah');
}

test('a tap on an avatar saves it, and the menu shows it too', async ({ page }) => {
  await profile(page);
  await page.getByRole('button', { name: 'Change picture' }).click();
  const sheet = page.getByRole('dialog', { name: 'Choose your picture' });
  await expect(sheet.locator('button[aria-pressed]')).toHaveCount(35);
  const compass = sheet.getByRole('button', { name: 'Compass' });
  await compass.click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('main section svg[viewBox="0 0 24 24"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Change picture' }).click();
  await expect(compass).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
});

test('the save bar shows only while something is not saved', async ({ page }) => {
  await profile(page);
  const save = page.getByRole('button', { name: 'Save', exact: true });
  const field = page.locator('#profile-display-name');
  await expect(save).toHaveCount(0);
  await field.fill('Abdullah R');
  await expect(save).toBeInViewport();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(field).toHaveValue('Abdullah');
  await expect(save).toHaveCount(0);
  await field.fill('Abdullah S');
  await save.click();
  await expect(page.getByRole('status').filter({ hasText: /saved/i })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Abdullah S');
  await expect(save).toHaveCount(0);
});

for (const lang of ['en', 'bn'] as const)
  test(`the page and the picker fit from 320 px, and pass axe (${lang})`, async ({ page }) => {
    await profile(page, lang);
    const wide = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const axe = async (part: string) =>
      (await new AxeBuilder({ page }).include(part).analyze()).violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`
      );
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const width of [320, 375, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await wide()).toBeLessThanOrEqual(0);
      }
      await expect.poll(() => axe('main')).toEqual([]);
      await page.setViewportSize({ width: 320, height: 800 });
      await page.getByRole('button', { name: /Change picture|ছবি বদলান/ }).click();
      const sheet = page.getByRole('dialog');
      await expect(sheet).toBeVisible();
      const cut = await sheet
        .locator('button span')
        .evaluateAll((all) =>
          all
            .filter((el) => el.textContent && el.scrollWidth > el.clientWidth + 1 && el.clientWidth)
            .map((el) => el.textContent)
        );
      expect(cut).toEqual([]);
      await expect.poll(() => axe('[role=dialog]')).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
    }
  });
