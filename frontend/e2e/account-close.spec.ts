import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';

// Deleting an account on the website: closed at once, deleted after 30 days, and brought
// back by a button (owner, 2026-12-28). Firebase and the server are answered here, so no
// real account is involved.

test.use({ viewport: { width: 375, height: 812 } });

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const json = (route: Route, status: number, body: unknown) =>
  route.fulfill({
    status,
    headers: { ...CORS, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = () => {
  const now = Math.floor(Date.now() / 1000);
  const claims = { user_id: 'u1', sub: 'u1', auth_time: now, iat: now, exp: now + 3600 };
  return `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.sig`;
};
const PERSON = {
  localId: 'u1',
  email: 'person@example.test',
  emailVerified: true,
  providerUserInfo: [{ providerId: 'password', email: 'person@example.test' }],
};
const DAY = '2027-01-27T06:00:00.000Z';

/** A server with one account; `closed` is what a sign-in is told about it. */
async function mockServer(page: Page, closed: null | { canReopen: boolean }) {
  const state = { closed, writes: [] as string[] };
  await page.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const isApi = url.pathname.startsWith('/api/');
    if (url.hostname === 'localhost' && !isApi) return route.continue();
    if (request.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: { ...CORS, 'access-control-allow-methods': '*' },
      });
    if (isApi) {
      const call = `${request.method()} ${url.pathname}`;
      if (call.includes('/api/user/me') && request.method() !== 'GET') state.writes.push(call);
      if (call === 'POST /api/user/me/close') {
        state.closed = { canReopen: true };
        return json(route, 200, { ok: true, deleteAfter: DAY });
      }
      if (call === 'POST /api/user/me/reopen') {
        state.closed = null;
        return json(route, 200, { ok: true });
      }
      if (url.pathname === '/api/auth/verify')
        return state.closed
          ? json(route, 403, {
              ok: false,
              error: 'account_closed',
              deleteAfter: DAY,
              ...state.closed,
            })
          : json(route, 200, {
              ok: true,
              user: { uid: 'u1', displayName: 'Person', gender: 'male', onboardedAt: DAY },
            });
      return json(route, 503, { ok: false, error: 'not in this test' });
    }
    if (url.hostname.startsWith('securetoken.')) {
      const t = token();
      return json(route, 200, {
        id_token: t,
        refresh_token: 'r',
        expires_in: '3600',
        user_id: 'u1',
      });
    }
    if (url.hostname.startsWith('identitytoolkit.'))
      return json(
        route,
        200,
        url.pathname.endsWith(':lookup')
          ? { users: [PERSON] }
          : { ...PERSON, idToken: token(), refreshToken: 'r', expiresIn: '3600' }
      );
    return route.abort();
  });
  return state;
}

async function signIn(page: Page) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill('person@example.test');
  await page.locator('input[type="password"]').fill('mock-only-value');
  await page.locator('form button[type="submit"]').click();
}

const gate = (page: Page) => page.getByTestId('closed-account');

test('closing is offered first, and signs the person out with the day', async ({ page }) => {
  const server = await mockServer(page, null);
  await signIn(page);
  await expect(page).not.toHaveURL(/login/);
  await page.goto('/settings#delete-account');
  await page.getByRole('button', { name: 'Delete account', exact: true }).click();
  await expect(page.getByRole('radio', { name: /Close now, delete after 30 days/ })).toBeChecked();
  await page.getByRole('button', { name: 'Close my account' }).click();
  await page.getByPlaceholder('Your password').fill('mock-only-value');
  await page.getByRole('button', { name: 'Verify & close' }).click();
  await expect(page.getByText(/sign in before January 27, 2027/)).toBeVisible();
  expect(server.writes.filter((w) => !w.startsWith('PATCH'))).toEqual(['POST /api/user/me/close']);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('bustandeen_idToken')))
    .toBeNull();
});

test('deleting now is a choice of its own', async ({ page }) => {
  const server = await mockServer(page, null);
  await signIn(page);
  await expect(page).not.toHaveURL(/login/);
  await page.goto('/settings#delete-account');
  await page.getByRole('button', { name: 'Delete account', exact: true }).click();
  await page.getByRole('radio', { name: /Delete now, for good/ }).check();
  await page.getByRole('button', { name: 'Yes, delete my account' }).click();
  await page.getByPlaceholder('Your password').fill('mock-only-value');
  await page.getByRole('button', { name: 'Verify & delete' }).click();
  await expect.poll(() => server.writes).toContain('DELETE /api/user/me');
  expect(server.writes).not.toContain('POST /api/user/me/close');
});

test('signing in shows the way back, and only the button takes it', async ({ page }) => {
  const server = await mockServer(page, { canReopen: true });
  await signIn(page);
  await expect(gate(page)).toContainText('January 27, 2027');
  await page.reload();
  await expect(gate(page)).toBeVisible();
  expect(server.writes).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  await gate(page).getByRole('button', { name: 'Bring my account back' }).click();
  await expect(gate(page)).toHaveCount(0);
  await expect(page.getByRole('navigation').first()).toBeVisible();
  expect(server.writes).toContain('POST /api/user/me/reopen');
});

test('an account our team closed has no such button, in Bangla too', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bustandeen_lang', 'bn'));
  await mockServer(page, { canReopen: false });
  await signIn(page);
  await expect(gate(page)).toContainText('ansar@bustandeen.com');
  await expect(gate(page).getByRole('button')).toHaveText(['সাইন আউট']);
  await gate(page).getByRole('button').click();
  await expect(gate(page)).toHaveCount(0);
});
