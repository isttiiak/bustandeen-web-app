import { expect, type Page, type Route } from '@playwright/test';

/**
 * A signed-in admin panel without Firebase or a backend: both are answered
 * here, so no real account or password is involved. Return a reply for a
 * path or a Firebase operation, 'abort' for "no network", or nothing for the
 * default (a Servant whose lists are all empty).
 */
export type Reply = [status: number, body: unknown] | 'abort';

interface AdminMock {
  api?: (path: string, method: string) => Reply | undefined;
  firebase?: (operation: string) => Reply | undefined;
  /** How long ago the password was entered, in seconds (0 by default). */
  passwordAge?: () => number;
}

export const servant: Reply = [
  200,
  { ok: true, email: 'servant@example.test', role: 'servant', ansarDomain: null, mfa: 'ok' },
];

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const send = (route: Route, reply: Reply) =>
  reply === 'abort'
    ? route.abort()
    : route.fulfill({
        status: reply[0],
        headers: { ...CORS, 'content-type': 'application/json' },
        body: JSON.stringify(reply[1]),
      });

const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (age = 0) => {
  const now = Math.floor(Date.now() / 1000);
  const claims = { user_id: 'u1', sub: 'u1', auth_time: now - age, iat: now, exp: now + 3600 };
  return `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.sig`;
};

/** Returns the API calls made so far ("GET /api/admin/..."). */
export async function mockAdmin(page: Page, mock: AdminMock = {}): Promise<string[]> {
  const calls: string[] = [];
  await page.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const isApi = url.hostname === 'localhost' && url.pathname.startsWith('/api/');
    if (url.hostname === 'localhost' && !isApi) return route.continue();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    if (isApi) {
      calls.push(`${request.method()} ${url.pathname}`);
      const own = mock.api?.(url.pathname, request.method());
      if (own) return send(route, own);
      if (url.pathname.endsWith('/auth/session')) return send(route, servant);
      if (url.pathname.endsWith('/stats/queue'))
        return send(route, [200, { ok: true, counts: {}, items: [] }]);
      if (url.pathname.endsWith('/auth/email-choices'))
        return send(route, [200, { ok: true, choices: { digest: true } }]);
      return send(route, [200, { ok: true }]);
    }
    if (url.hostname.startsWith('securetoken.')) {
      const t = token(mock.passwordAge?.());
      return send(route, [
        200,
        { id_token: t, access_token: t, refresh_token: 'r', expires_in: '3600', user_id: 'u1' },
      ]);
    }
    if (url.hostname.startsWith('identitytoolkit.')) {
      const operation = url.pathname.split(':').pop() ?? '';
      const own = mock.firebase?.(operation);
      if (own) return send(route, own);
      const email = 'servant@example.test';
      return send(route, [
        200,
        operation === 'lookup'
          ? { users: [{ localId: 'u1', email, emailVerified: true, providerUserInfo: [] }] }
          : {
              localId: 'u1',
              email,
              idToken: token(mock.passwordAge?.()),
              refreshToken: 'r',
              expiresIn: '3600',
            },
      ]);
    }
    return route.abort();
  });
  return calls;
}

export async function signIn(page: Page): Promise<void> {
  await page.locator('#admin-email').fill('servant@example.test');
  await page.locator('#admin-password').fill('mock-only-value');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

/** The menu of a phone, which is what the tests run on. */
export const openMenu = (page: Page): Promise<void> =>
  page.getByRole('button', { name: /Menu$/ }).click();

/** Signs in and waits until the panel is open, so the next page.goto finds
 *  the sign-in already stored. */
export async function openPanel(page: Page): Promise<void> {
  await page.goto('/admin');
  await signIn(page);
  await expect(page.getByRole('heading', { name: 'Admin overview' })).toBeVisible();
}
