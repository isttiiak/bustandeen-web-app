import { expect, test } from '@playwright/test';

// The 99 Names page: a Name opens in a pop-up that keeps the keyboard, and no
// audio is offered or requested while there is no approved source for it.
test('a Name opens large, keeps the focus inside, and gives it back', async ({ page }) => {
  const audio: string[] = [];
  page.on('request', (r) => {
    if (/\.mp3|islamicapi/.test(r.url())) audio.push(r.url());
  });
  await page.goto('/demo/brother');
  await expect(page.getByText('Demo Mode')).toBeVisible();
  await page.evaluate(() => {
    window.history.pushState({}, '', '/library/asma-ul-husna');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

  // The card reads out its Arabic and its meaning, not only the name.
  const card = page.getByRole('button', { name: /Ar-Rahman/ }).first();
  await expect(card).toContainText('Ar-Rahman');
  await expect(card).not.toHaveAttribute('aria-label');
  await card.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Ar-Rahman');
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    await expect(dialog.locator(':focus')).toHaveCount(1);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(card).toBeFocused();

  // A tap beside the pop-up closes it too.
  await card.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(0);

  await expect(page.getByRole('button', { name: /pronunciation|Listen/i })).toHaveCount(0);
  expect(audio).toEqual([]);
});
