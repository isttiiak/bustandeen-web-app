import { expect, test } from '@playwright/test';
import { adminRead } from './adminData.js';
import { mockAdmin, signIn } from './adminMock.js';

// Admin audit 2026-12-24, PR 2: emails from the panel (Firebase and the API
// are answered by e2e/adminMock.ts, nothing is sent).

test.use({ colorScheme: 'dark', serviceWorkers: 'block' });

const campaign = (sent: number) => ({
  _id: 'c1',
  subject: 'Ramadan update',
  audience: 'all',
  notSetMode: 'skip',
  createdBy: 'servant@example.test',
  createdAt: '2026-12-01T10:00:00Z',
  total: 60,
  sent,
  failed: 0,
  pending: 60 - sent,
  skipped: 0,
  state: 'paused',
  pausedReason: null as string | null,
  working: false,
});
const audience = {
  ok: true,
  brothers: 30,
  sisters: 30,
  notSet: 0,
  notSetUsers: [],
  notSetListTruncated: false,
  optedOut: 0,
  trailer: 'Warm regards,\nBustandeen\nNourish Your Deen',
  maxLength: 10_000,
  sender: 'ansar@bustandeen.com',
};

test('the server sends by itself; it can be paused, resumed and cancelled', async ({ page }) => {
  let now = campaign(20);
  now.pausedReason = '8 emails in a row were refused.';
  const calls = await mockAdmin(page, {
    api: (path, method) => {
      if (path.endsWith('/update-emails/audience')) return [200, audience];
      const step = /\/c1\/(\w+)$/.exec(path)?.[1];
      if (step === 'resume') now = { ...campaign(20), state: 'sending' };
      // The server starts on its next 20 when the page asks it to go on.
      if (step === 'continue') now = { ...campaign(40), state: 'sending', working: true };
      if (step === 'pause') now = { ...campaign(40) };
      if (step === 'cancel') now = { ...campaign(40), state: 'cancelled' };
      if (step) return [200, { ok: true, campaign: now }];
      if (path.endsWith('/update-emails') && method === 'GET') {
        return [200, { ok: true, campaigns: [now] }];
      }
      return undefined;
    },
  });
  const steps = () => calls.filter((c) => c.includes('/c1/')).map((c) => c.split('/').pop());
  await page.goto('/admin/broadcast');
  await signIn(page);
  await page
    .getByRole('button', { name: /update email/i })
    .first()
    .click();
  await expect(page.getByText('Paused by the server: 8 emails in a row')).toBeVisible();
  await page.getByRole('button', { name: 'Resume (40 left)' }).click();
  await expect(page.getByText('40 accounts still waiting')).toBeVisible();
  expect(steps()).toEqual([]);
  await page.getByRole('button', { name: 'Resume sending' }).click();
  await expect(page.getByText('You can close this page')).toBeVisible();
  // Nobody was sending it, so the open page asked once.
  await expect(page.getByText('40/60 sent')).toBeVisible();
  expect(steps()).toEqual(['resume', 'continue']);
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');

  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText('Paused.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel the rest' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel the rest' }).click();
  await expect(page.getByText('20 not sent', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Resume|Pause|Cancel)/ })).toHaveCount(0);
  expect(steps()).toEqual(['resume', 'continue', 'pause', 'cancel']);

  // The counter includes the closing lines, and too long cannot be sent.
  await page.getByRole('radio', { name: /^All/ }).check();
  await page.getByRole('textbox', { name: 'Subject' }).fill('Hi');
  await page.getByRole('textbox', { name: 'Message' }).fill('x'.repeat(9_999));
  await expect(page.getByText(/Shorten it by \d+/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send update' })).toBeDisabled();
});

test('each person has their own reply draft', async ({ page }) => {
  const writer = (n: number) => ({
    _id: `m${n}`,
    kind: 'contact',
    name: `Writer ${n}`,
    email: `writer${n}@example.test`,
    message: `Question ${n}`,
    status: 'open',
    createdAt: '2026-12-01T10:00:00Z',
  });
  await mockAdmin(page, {
    api: (path) =>
      path === '/api/admin/feedback'
        ? [200, { ok: true, messages: [writer(1), writer(2)], total: 2, page: 1, limit: 100 }]
        : undefined,
  });
  await page.goto('/admin/compose-email');
  await signIn(page);
  const box = page.getByRole('textbox', { name: 'Your reply…' });
  const open = (n: number) => page.getByRole('button', { name: `Writer ${n}` }).click();
  await open(1);
  await box.fill('Private words for Writer 1');
  await page.getByRole('button', { name: 'Back to list' }).click();
  await open(2);
  await expect(box).toHaveValue('');
  await page.getByRole('button', { name: 'Back to list' }).click();
  await open(1);
  await expect(box).toHaveValue('Private words for Writer 1');
});

test('an email that did not go out says so and keeps the text', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) => {
      if (path.endsWith('/custom-email')) {
        return [502, { ok: false, error: 'The email was not sent.' }];
      }
      if (path.endsWith('/timeline')) return [200, { ok: true, events: [] }];
      if (path === '/api/admin/users/u9') {
        const user = {
          uid: 'u9',
          email: 'someone@example.test',
          createdAt: '2026-10-01T10:00:00Z',
          totalCount: 0,
          reengagementEmailCount: 0,
          disabled: false,
          admin: null,
        };
        return [200, { ok: true, user }];
      }
      return undefined;
    },
  });
  await page.goto('/admin/users/u9');
  await signIn(page);
  await page.getByRole('button', { name: 'Compose custom email' }).click();
  await page.getByRole('textbox', { name: 'Subject' }).fill('Salam');
  await page.getByRole('button', { name: 'Send this email' }).click();
  await expect(page.getByRole('alert')).toContainText('was not sent');
  await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue('Salam');
  await expect(page.getByText('Sent.', { exact: true })).toHaveCount(0);
});

test('people who turned update emails off are counted, and cannot be sent a nudge', async ({
  page,
}) => {
  await mockAdmin(page, {
    api: (path, method) => {
      if (path.endsWith('/users/uid1')) {
        const [status, body] = adminRead(path) as [number, { user: object }];
        return [status, { ...body, user: { ...body.user, emailOptOutAt: '2026-12-20T10:00:00Z' } }];
      }
      if (path.endsWith('/update-emails') && method === 'GET') {
        const done = { ...campaign(58), pending: 0, skipped: 2, state: 'done' };
        return [200, { ok: true, campaigns: [done] }];
      }
      return adminRead(path);
    },
  });
  await page.goto('/admin/broadcast');
  await signIn(page);
  await page
    .getByRole('button', { name: /update email/i })
    .first()
    .click();
  await expect(page.getByText('7 turned update emails off')).toBeVisible();
  await expect(page.getByText('2 skipped')).toBeVisible();

  await page.goto('/admin/users/uid1');
  await expect(page.getByText(/^Turned off/)).toBeVisible();
  await expect(page.getByText('a re-engagement email cannot be sent')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Draft re-engagement email' })).toHaveCount(0);
});

test('an Ansar prepares an update, the Servant sends it (D2)', async ({ page }) => {
  let role = 'ansar';
  let list: object[] = [];
  const prepared = { ...campaign(0), createdBy: 'ansar@example.test', state: 'prepared' };
  const calls = await mockAdmin(page, {
    api: (path, method) => {
      if (path.endsWith('/auth/session')) {
        const ansarDomain = role === 'ansar' ? 'general' : null;
        const email = 'servant@example.test';
        return [200, { ok: true, email, role, ansarDomain, mfa: 'ok' }];
      }
      if (path.endsWith('/c1/send')) {
        return [200, { ok: true, campaign: { ...prepared, state: 'sending', working: true } }];
      }
      if (path.endsWith('/update-emails')) {
        if (method === 'GET') return [200, { ok: true, campaigns: list }];
        list = [prepared];
        return [200, { ok: true, campaign: prepared }];
      }
      return adminRead(path);
    },
  });
  const open = () =>
    page
      .getByRole('button', { name: /update email/i })
      .first()
      .click();
  await page.goto('/admin/broadcast');
  await signIn(page);
  await open();
  await page.getByRole('textbox', { name: 'Subject' }).fill('Ramadan update');
  await page.getByRole('radio', { name: /^Brothers/ }).check();
  await expect(page.getByRole('button', { name: 'Send update' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Save for the Servant' }).click();
  await expect(page.getByText('It is for all brothers (400 accounts).')).toBeVisible();
  await expect(page.getByText('Nothing is emailed until the Servant sends it')).toBeVisible();
  await page.getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText('It waits for the Servant to send it.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel it' })).toBeVisible();

  role = 'servant';
  await page.reload();
  await open();
  await expect(page.getByText('It waits for you to send it.')).toBeVisible();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const ask = page.getByRole('alertdialog');
  await expect(ask).toContainText('prepared by ansar@example.test');
  expect(calls.filter((c) => c.endsWith('/send'))).toEqual([]);
  await ask.getByRole('button', { name: 'Send' }).click();
  await expect.poll(() => calls.filter((c) => c.endsWith('/send')).length).toBe(1);
});

test('a test text cannot reach everyone by mistake', async ({ page }) => {
  const calls = await mockAdmin(page, {
    api: (path, method) =>
      path.endsWith('/update-emails') && method === 'POST'
        ? [200, { ok: true, campaign: { ...campaign(60), state: 'done' } }]
        : adminRead(path),
  });
  const sends = () => calls.filter((c) => c === 'POST /api/admin/update-emails').length;
  const send = page.getByRole('button', { name: 'Send update' });
  const ask = page.getByRole('alertdialog');
  const openTab = () => page.getByRole('button', { name: 'Update emails' }).click();
  await page.goto('/admin/broadcast');
  await signIn(page);
  await openTab();

  // Nobody is chosen beforehand.
  await page.getByRole('textbox', { name: 'Subject' }).fill('Salam');
  await expect(page.getByText('Choose who gets it')).toBeVisible();
  await expect(page.getByRole('radio', { name: /^(Brothers|Sisters|All) / })).toHaveCount(3);
  for (const name of [/^Brothers/, /^Sisters/, /^All/]) {
    await expect(page.getByRole('radio', { name })).not.toBeChecked();
  }
  await expect(send).toBeDisabled();

  // Not tested: one more question, and saying no sends nothing.
  await page.getByRole('radio', { name: /^All/ }).check();
  await send.click();
  await expect(ask).toContainText('Send it without a test?');
  await expect(ask).toContainText('all brothers and sisters (700 accounts)');
  await ask.getByRole('button', { name: 'Cancel' }).click();
  expect(sends()).toBe(0);

  // A test goes to the typed address, and the page remembers both.
  await page.getByRole('button', { name: 'Custom recipients' }).click();
  await page.getByRole('textbox', { name: 'Recipient emails' }).fill('me@example.test');
  await send.click();
  await expect(ask).toContainText('only the address you typed');
  await ask.getByRole('button', { name: 'Send' }).click();
  await expect.poll(sends).toBe(1);
  await page.getByRole('button', { name: /Menu$/ }).click();
  await page.getByRole('link', { name: 'Guide' }).click();
  await page.getByRole('button', { name: /Menu$/ }).click();
  await page.getByRole('link', { name: 'Broadcast' }).click();
  await openTab();
  await expect(page.getByRole('textbox', { name: 'Recipient emails' })).toHaveValue(
    'me@example.test'
  );
  await expect(page.getByRole('textbox', { name: 'Subject' })).toHaveValue('Salam');

  // The tested text: only the last question, which says who gets it.
  await page.getByRole('button', { name: 'Choose a group' }).click();
  await expect(send).toBeDisabled();
  await page.getByRole('radio', { name: /^All/ }).check();
  await send.click();
  await expect(ask).toContainText('Send this update?');
  await expect(ask).toContainText('to all brothers and sisters (700 accounts)');
  await ask.getByRole('button', { name: 'Send' }).click();
  await expect.poll(sends).toBe(2);
  // Afterwards nobody is chosen again.
  await expect(page.getByRole('radio', { name: /^All/ })).not.toBeChecked();
});
