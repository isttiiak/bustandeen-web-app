import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';

// A new account is asked "brother or sister?" once, in the first-run setup, and may leave
// it open (owner, 2026-12-30). Firebase and the server are answered here: no real account.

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
  const claims = { user_id: 'new1', sub: 'new1', auth_time: now, iat: now, exp: now + 3600 };
  return `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.sig`;
};
const PERSON = {
  localId: 'new1',
  email: 'new@example.test',
  emailVerified: true,
  providerUserInfo: [{ providerId: 'password', email: 'new@example.test' }],
};

interface Account {
  uid: string;
  gender?: string;
  onboardingRequired: boolean;
  onboardedAt: string | null;
}

/** A server that creates the account at the first verify, `delay` ms after it is asked. */
async function mockServer(
  page: Page,
  { delay = 0, signupGender, old = false }: { delay?: number; signupGender?: string; old?: boolean }
) {
  const state = {
    account: null as Account | null,
    patches: [] as Record<string, unknown>[],
    verifyBody: null as Record<string, unknown> | null,
  };
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const isApi = url.pathname.startsWith('/api/');
    if (url.hostname === 'localhost' && !isApi) return route.continue();
    if (request.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: { ...CORS, 'access-control-allow-methods': '*' },
      });
    if (url.pathname === '/api/auth/signup/check')
      return json(route, 200, { ok: true, email: PERSON.email, firstName: 'Amina' });
    if (url.pathname === '/api/auth/signup/complete')
      return json(route, 200, { ok: true, email: PERSON.email, gender: signupGender });
    if (url.pathname === '/api/auth/verify') {
      const body = request.postDataJSON() as { gender?: string };
      state.verifyBody ??= body;
      await new Promise((r) => setTimeout(r, delay));
      state.account ??= {
        uid: 'new1',
        gender: body.gender,
        onboardingRequired: !old,
        onboardedAt: null,
      };
      return json(route, 200, { ok: true, user: state.account });
    }
    if (url.pathname === '/api/user/me') {
      if (!state.account) return json(route, 404, { ok: false, error: 'User not found' });
      if (request.method() === 'PATCH') {
        const patch = request.postDataJSON() as { gender?: string; onboarded?: true };
        state.patches.push(patch);
        if (patch.gender) state.account.gender = patch.gender;
        if (patch.onboarded) state.account.onboardedAt = '2026-12-30T06:00:00.000Z';
      }
      return json(route, 200, { ok: true, user: state.account });
    }
    if (isApi) return json(route, 503, { ok: false, error: 'not in this test' });
    if (url.hostname.startsWith('securetoken.'))
      return json(route, 200, {
        id_token: token(),
        refresh_token: 'r',
        expires_in: '3600',
        user_id: 'new1',
      });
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

async function finishSignUp(page: Page) {
  await page.goto(`/signup/complete?token=${'t'.repeat(43)}`);
  await page.locator('#complete-password').fill('mock-only-value');
  await page.locator('#complete-confirm').fill('mock-only-value');
  await page.getByRole('button', { name: 'Create my account' }).click();
}

const bar = (page: Page) => page.getByText('Personalise Bustandeen for you.');
const question = (page: Page) =>
  page.getByRole('heading', { name: 'Are you a brother or a sister?' });
const setupStart = (page: Page) => page.getByRole('heading', { name: 'Where do you pray?' });

test('a new account is asked once, in the setup, even in a browser that did the setup before', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('bustandeen_onboarded', '1');
  });
  // Slower than the profile request and its one retry, as on a server that is waking up.
  const server = await mockServer(page, { delay: 3000 });
  await finishSignUp(page);
  await expect(page).not.toHaveURL(/signup/);
  await expect(bar(page)).toHaveCount(0);
  await expect(question(page)).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/welcome$/);
  await expect(bar(page)).toHaveCount(0);
  await expect(page.getByText('Step 1 of 4')).toBeVisible();
  await expect(page.getByText(/Rayhanah/)).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).include('#main').analyze();
  expect(axe.violations).toEqual([]);

  await page.getByRole('radio', { name: 'Sister' }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(setupStart(page)).toBeVisible();
  await expect.poll(() => server.patches).toContainEqual({ gender: 'female' });
  // Back shows the answer, still as step 1 of 4.
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Sister' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Skip setup' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('a[href="/zikr"]').first()).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

for (const how of ['Skip setup', 'Continue without answering'])
  test(`"${how}" saves no gender and nothing asks again`, async ({ page }) => {
    const server = await mockServer(page, {});
    await finishSignUp(page);
    await expect(question(page)).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: how }).click();
    if (how !== 'Skip setup') {
      await expect(setupStart(page)).toBeVisible();
      await page.getByRole('button', { name: 'Skip setup' }).click();
    }
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => server.patches).toContainEqual({ onboarded: true });
    await page.reload();
    await expect(page.locator('a[href="/zikr"]').first()).toBeVisible();
    await expect(bar(page)).toHaveCount(0);
    expect(server.patches.some((p) => 'gender' in p)).toBe(false);
  });

test('an answer tapped before "Skip setup" is kept', async ({ page }) => {
  const server = await mockServer(page, {});
  await finishSignUp(page);
  await page.getByRole('radio', { name: 'Brother' }).click({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Skip setup' }).click();
  await expect.poll(() => server.patches).toContainEqual({ gender: 'male' });
  await expect(page.locator('a[href="/zikr"]').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('a[href="/zikr"]').first()).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});

test('a gender given in the phone app is sent on and not asked again', async ({ page }) => {
  const server = await mockServer(page, { delay: 1000, signupGender: 'female' });
  await finishSignUp(page);
  await expect(setupStart(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
  await expect(question(page)).toHaveCount(0);
  expect(server.verifyBody).toMatchObject({ gender: 'female' });
});

test('an older account without a gender still gets the bar, until it is closed', async ({
  page,
}) => {
  await mockServer(page, { old: true });
  await finishSignUp(page);
  await expect(bar(page)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Close', exact: true }).first().click();
  await expect(bar(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('a[href="/zikr"]').first()).toBeVisible();
  await expect(bar(page)).toHaveCount(0);
});
