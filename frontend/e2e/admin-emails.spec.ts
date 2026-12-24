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

test('an update that stopped halfway is resumed from the history', async ({ page }) => {
  let sent = 20;
  const calls = await mockAdmin(page, {
    api: (path, method) => {
      if (path.endsWith('/update-emails/audience')) return [200, audience];
      if (path.endsWith('/c1/continue')) {
        sent += 20;
        return [200, { ok: true, campaign: campaign(sent), busy: false }];
      }
      if (path.endsWith('/update-emails') && method === 'GET') {
        return [200, { ok: true, campaigns: [campaign(sent)] }];
      }
      return undefined;
    },
  });
  await page.goto('/admin/broadcast');
  await signIn(page);
  const tab = page.getByRole('button', { name: /update email/i });
  await tab.first().click();
  await page.getByRole('button', { name: 'Resume (40 left)' }).click();
  await expect(page.getByText('40 accounts still waiting')).toBeVisible();
  expect(calls.filter((c) => c.endsWith('/continue'))).toHaveLength(0);
  await page.getByRole('button', { name: 'Resume sending' }).click();
  await expect(page.getByText('60/60 sent')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Resume/ })).toHaveCount(0);
  expect(calls.filter((c) => c.endsWith('/continue'))).toHaveLength(2);

  // The counter includes the closing lines, and too long cannot be sent.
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
        const done = { ...campaign(58), pending: 0, skipped: 2 };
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
