import { expect, test, type Page } from '@playwright/test';

// The public account deletion page (Google Play's link): it opens signed out, by
// its own address, in both languages, and its link lands on the one deletion
// flow, in Settings under Delete data or account.

test.use({ viewport: { width: 375, height: 812 } });

test.beforeEach(async ({ context }) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
});

const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const [lang, heading, app] of [
  ['en', 'Delete your Bustandeen account', 'In the Android app'],
  ['bn', 'আপনার Bustandeen অ্যাকাউন্ট মুছে ফেলুন', 'অ্যান্ড্রয়েড অ্যাপে'],
] as const) {
  test(`opens signed out by its address (${lang})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem('bustandeen_lang', l), lang);
    await page.goto('/delete-account');
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: app })).toBeVisible();
    await expect(page.getByRole('link', { name: 'ansar@bustandeen.com' })).toHaveAttribute(
      'href',
      'mailto:ansar@bustandeen.com'
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://bustandeen.com/delete-account'
    );
    expect(await noSideScroll(page)).toBe(true);
  });
}

test('signed out, its Settings link asks to sign in and keeps the place to return to', async ({
  page,
}) => {
  await page.goto('/delete-account');
  await page.getByRole('link', { name: 'Open Delete account in Settings' }).click();
  await page.getByTestId('preview-gate').getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => sessionStorage.getItem('bustandeen_redirect'))).toBe(
    '/settings/erase#delete-account'
  );
});

test('signed in, its Settings link lands on the delete account panel', async ({ page }) => {
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await page.evaluate(() => {
    window.history.pushState({}, '', '/delete-account');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await page.getByRole('link', { name: 'Open Delete account in Settings' }).click();
  await expect(page.getByRole('button', { name: 'Delete account', exact: true })).toBeInViewport();
});
