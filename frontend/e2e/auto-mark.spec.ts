import { expect, test } from '@playwright/test';
import { AT, enterDemo, go } from './characterize.js';

// "Auto-mark prayers": off at first, turned on only after "I understand", then its extras.
// The check-in itself is tested in components/salat/autoMarkGate.test.ts.

test('turning on auto-mark needs the consent, and shows its extras, each off', async ({
  page,
  context,
}) => {
  await context.route(
    (url) => url.hostname !== 'localhost',
    (route) => route.abort()
  );
  await enterDemo(page, { as: 'brother', at: AT.day });
  await go(page, '/salat');
  await expect(page.getByText(/^Will be marked at/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Prayer Tracker settings' }).click();
  const section = page.getByTestId('auto-mark-settings');
  const on = section.getByRole('switch', { name: 'Auto-mark prayers' });
  await expect(on).not.toBeChecked();
  await expect(section.getByRole('switch')).toHaveCount(1);

  await on.click();
  const consent = page.getByRole('dialog', { name: 'Mark my prayers for me' });
  const turnOn = consent.getByRole('button', { name: 'Turn on' });
  await expect(turnOn).toBeDisabled();
  await consent.getByRole('button', { name: 'Not now' }).click();
  await expect(on).not.toBeChecked();

  await on.click();
  await consent.getByRole('checkbox').check();
  await turnOn.click();
  await expect(on).toBeChecked();
  for (const name of ['Place', 'Tasbīḥ', 'Ayatul Kursi']) {
    await expect(section.getByRole('switch', { name })).not.toBeChecked();
  }
  await expect(section.getByText(/^Next check-in:/)).toBeVisible();
});
