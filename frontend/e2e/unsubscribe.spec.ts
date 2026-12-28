import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockAdmin } from './adminMock.js';

// The link at the end of an update email (admin audit 2026-12-24, S9). API
// answers are mocked; nothing leaves the machine.

const mock = async (page: Page, answer: (on: boolean) => { status?: number; json: object }) => {
  const asked: unknown[] = [];
  await page.route(
    (url) => url.hostname !== 'localhost' || url.pathname.startsWith('/api/'),
    (route) => {
      if (!route.request().url().endsWith('/api/email/updates')) return route.abort();
      const body = route.request().postDataJSON() as { on: boolean };
      asked.push(body);
      return route.fulfill(answer(body.on));
    }
  );
  return asked;
};

test('nothing changes until the button is pressed, and it can be undone', async ({ page }) => {
  const asked = await mock(page, (on) => ({ json: { ok: true, on } }));
  await page.goto('/unsubscribe?token=abc.def');
  await expect(page.getByRole('heading', { name: 'Stop update emails?' })).toBeVisible();
  // Polled: while the page fades in, its colours are half transparent.
  await expect
    .poll(async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id))
    .toEqual([]);
  expect(asked).toEqual([]);

  await page.getByRole('button', { name: 'Stop update emails' }).click();
  await expect(page.getByRole('heading', { name: 'Update emails are off' })).toBeVisible();
  await page.getByRole('button', { name: 'Turn them back on' }).click();
  await expect(page.getByRole('heading', { name: 'Update emails are on' })).toBeVisible();
  expect(asked).toEqual([
    { token: 'abc.def', on: false },
    { token: 'abc.def', on: true },
  ]);
});

test('a damaged link says what to do instead', async ({ page }) => {
  await mock(page, () => ({ status: 400, json: { ok: false, error: 'link_invalid' } }));
  await page.goto('/unsubscribe');
  await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible();
  await page.goto('/unsubscribe?token=cut');
  await page.getByRole('button', { name: 'Stop update emails' }).click();
  await expect(page.getByRole('heading', { name: 'This link does not work' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open Settings' })).toBeVisible();
});

test('a failed save says so and can be tried again', async ({ page }) => {
  let down = true;
  await mock(page, (on) =>
    down ? { status: 500, json: { ok: false } } : { json: { ok: true, on } }
  );
  await page.goto('/unsubscribe?token=abc.def');
  const stop = page.getByRole('button', { name: 'Stop update emails' });
  await stop.click();
  await expect(page.getByRole('alert')).toContainText('Could not save');
  down = false;
  await stop.click();
  await expect(page.getByRole('heading', { name: 'Update emails are off' })).toBeVisible();
});

test('the switch in Settings shows what is stored and saves a change', async ({ page }) => {
  let emailUpdates = false;
  let down = false;
  const saved: unknown[] = [];
  await page.addInitScript(() => localStorage.setItem('bustandeen_lang', 'en'));
  await mockAdmin(page, {
    api: (path, method) => {
      if (path !== '/api/user/me' && path !== '/api/auth/verify') return undefined;
      if (method === 'PATCH') {
        if (down) return [500, { ok: false }];
        emailUpdates = !emailUpdates;
        saved.push(emailUpdates);
      }
      const user = { uid: 'u1', email: 'servant@example.test', gender: 'male', emailUpdates };
      return [200, { ok: true, user }];
    },
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill('servant@example.test');
  await page.getByLabel('Password', { exact: true }).fill('not-a-real-password');
  await page.getByRole('button', { name: /^(log|sign) in$/i }).click();
  await page.waitForURL((url) => url.pathname === '/');
  await page.goto('/settings/privacy');
  const toggle = page.getByRole('switch', { name: /Update emails/ });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect.poll(() => saved).toEqual([true]);
  down = true;
  await toggle.click();
  await expect(page.getByText('Could not save. Check your connection')).toBeVisible();
  await expect(toggle).toBeChecked();
});
