import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { adminRead } from './adminData.js';
import { mockAdmin, openPanel, type Reply } from './adminMock.js';

// Admin audit 2026-12-24, PR 10: queues and content tools (E16-E24, N4, N10).

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'parallel' });

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Polled, because cards fade in when a screen opens. */
const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 160)).join(' | ')}`
  );
const sent = async (page: Page, end: string, act: () => Promise<unknown>) => {
  const request = page.waitForRequest(
    (r) => !['GET', 'OPTIONS'].includes(r.method()) && r.url().endsWith(end)
  );
  await act();
  return (await request).postDataJSON() as Record<string, unknown>;
};
const id = (kind: string, n: number) => `${kind}f00000000000000000000${String(n).padStart(2, '0')}`;

test('a donation is found by what the donor wrote, and checked by copying', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/sadaqah');
  // On the card that waits; the list of all donations below has one too.
  await button(page, 'Copy the transaction ID TRX001').first().click();
  await expect(page.getByText('Copied the transaction ID.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('TRX001');
  await expect(page.getByText(/^Waiting \d+ days/)).toBeVisible();

  const asked = page.waitForRequest((r) => !!r.headers()['x-admin-search']);
  await page.getByLabel('Search the submissions').fill('আমিনা +880');
  const request = await asked;
  expect(decodeURIComponent(request.headers()['x-admin-search']!)).toBe('আমিনা +880');
  expect(request.url()).not.toContain('880');

  // From the audit log: this one only.
  const one = page.waitForRequest((r) => r.url().includes(`id=${id('5', 2)}`));
  await page.goto(`/admin/sadaqah?id=${id('5', 2)}`);
  await one;
  await button(page, 'Show all').click();
  await expect(page).toHaveURL(/\/admin\/sadaqah$/);
  await expect.poll(() => violations(page)).toEqual([]);
});

test('a quarter is chosen, and a running one warns before it is public', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00Z'));
  await mockAdmin(page, {
    api: (path) =>
      path.includes('/preview') ? [200, { received: 900, spent: 100 }] : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/sadaqah?tab=analytics');
  const quarter = page.getByLabel('Quarter', { exact: true });
  await expect(quarter).toHaveValue('2026-Q3');
  await quarter.selectOption('2026-Q4');
  await expect(page.getByText(/This quarter has not ended yet: /)).toBeVisible();
  await button(page, 'Calculate').click();
  await button(page, 'Publish').click();
  await expect(page.getByRole('alertdialog')).toContainText('has not ended yet');
});

test('feedback: a saved reply, a last look, and what was answered', async ({ page }) => {
  const message = {
    _id: id('7', 1),
    name: 'Amina',
    email: 'amina@example.test',
    message: 'Salam',
    category: ['Bug'],
    kind: 'feedback',
    status: 'open',
    createdAt: '2026-12-20T10:00:00.000Z',
    adminNote: 'Ask first',
    replies: [
      { body: 'An older answer', sentAt: '2026-12-21T10:00:00.000Z', sentBy: 'ansar@example.test' },
    ],
    repliedBy: 'ansar@example.test',
  };
  await mockAdmin(page, {
    api: (path): Reply | undefined =>
      path.endsWith('/admin/feedback')
        ? [200, { ok: true, messages: [message], total: 1 }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/feedback');
  await expect(page.getByText('An older answer')).toBeVisible();
  await expect(page.getByText('Ask first')).toBeVisible();

  await button(page, 'Reply').click();
  const box = page.getByLabel('Your reply…');
  await box.fill('Already typed');
  await page.getByLabel('Insert a saved reply').selectOption({ label: 'Thanks (English)' });
  await expect(box).toHaveValue('Already typed\n\nSalam Amina,\nThank you.');
  await button(page, 'Review reply').click();
  await expect(page.getByText('To Amina <amina@example.test>')).toBeVisible();
  await button(page, 'Back to editing').click();
  await box.fill('Changed');
  await button(page, 'Review reply').click();
  expect(await sent(page, '/reply', () => button(page, 'Send reply').click())).toEqual({
    body: 'Changed',
    also: [],
  });

  await button(page, 'Edit note').click();
  await page.getByLabel('Team note (never sent)').fill('');
  expect(await sent(page, '/note', () => button(page, 'Save note').click())).toEqual({ note: '' });
  await expect.poll(() => violations(page)).toEqual([]);
});

test('feedback: one reply answers the chosen messages of one person', async ({ page }) => {
  const from = (n: number, message: string) => ({
    _id: id('7', n),
    name: 'Amina',
    email: 'amina@example.test',
    message,
    category: ['Idea'],
    kind: 'feedback',
    status: 'open',
    lang: 'bn',
    createdAt: '2026-12-20T10:00:00.000Z',
  });
  const [logo, font, help] = [
    from(1, 'Logo please'),
    from(2, 'Font please'),
    from(3, 'I can help'),
  ];
  await mockAdmin(page, {
    api: (path): Reply | undefined => {
      if (path.endsWith('/same-sender')) return [200, { ok: true, messages: [font, help] }];
      if (path.endsWith('/admin/feedback'))
        return [200, { ok: true, messages: [logo], moreOpen: { [logo._id]: 2 }, total: 1 }];
      return adminRead(path);
    },
  });
  await openPanel(page);
  await page.goto('/admin/feedback');
  // The card says it before anything is clicked, and that line opens the reply too.
  await expect(button(page, 'Reply')).toBeVisible();
  await button(page, '2 more open messages from this person').click();

  // The start and the end stand there in the person's language, the cursor between them.
  const box = page.getByLabel('Your reply…');
  await expect(box).toHaveValue(/^আসসালামু আলাইকুম Amina,/);
  await expect(box).toBeFocused();
  await expect(button(page, 'Review reply')).toBeDisabled();
  await button(page, 'English').click();
  await expect(box).toHaveValue(/^Assalamu Alaikum Amina,\n\nThank you/);
  await button(page, 'Bangla').click();
  await button(page, 'English').click();
  await page.getByLabel('Insert a saved reply').selectOption({ label: 'Thanks (English)' });
  await expect(box).toHaveValue(
    'Assalamu Alaikum Amina,\n\nThank you.\n\nWarm regards,\nBustandeen\nNourish Your Deen'
  );

  await expect(page.getByText('2 more open messages from this person')).toBeVisible();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  await page.getByRole('checkbox', { name: /Font please/ }).check();
  await expect.poll(() => violations(page)).toEqual([]);
  await button(page, 'Review reply').click();
  await expect(page.getByText(/One email answers these 2 messages/)).toBeVisible();
  await expect(page.getByText('1 other message from this person stays open.')).toBeVisible();
  await expect.poll(() => violations(page)).toEqual([]);
  expect(await sent(page, '/reply', () => button(page, 'Send reply').click())).toEqual({
    body: 'Assalamu Alaikum Amina,\n\nThank you.\n\nWarm regards,\nBustandeen\nNourish Your Deen',
    also: [font._id],
  });
});

test('saved replies are written for the team', async ({ page }) => {
  await mockAdmin(page, {
    api: (path, method) => (method === 'GET' ? adminRead(path) : undefined),
  });
  await openPanel(page);
  await page.goto('/admin/feedback');
  await button(page, 'Reply').first().click();
  await button(page, 'Saved replies').click();
  await button(page, 'New reply').click();
  await button(page, 'Save').click();
  await expect(page.getByText('Write the reply in at least one language.')).toBeVisible();
  // Escape closes nothing that was written.
  await page.getByLabel(/^Name of this reply/).fill('Password');
  await page.keyboard.press('Escape');
  await page.getByLabel('Text in Bangla').fill('সালাম {{name}}');
  await expect.poll(() => violations(page)).toEqual([]);
  expect(await sent(page, '/reply-templates', () => button(page, 'Save').click())).toEqual({
    title: 'Password',
    en: '',
    bn: 'সালাম {{name}}',
  });
  await expect(page.getByRole('heading', { name: 'Saved replies' })).toBeVisible();
});

test('the library is searched, and an entry can change its shelf', async ({ page }) => {
  await mockAdmin(page, {
    api: (path, method) => (method === 'GET' ? adminRead(path) : undefined),
  });
  await openPanel(page);
  await page.goto('/admin/zikr-requests');
  const search = page.getByLabel('Search the library');
  await search.fill('nothing like it');
  await expect(page.getByText('0 of 1')).toBeVisible();
  await search.fill('سُبْحان');
  await button(page, 'Edit').click();
  const arabic = page.getByLabel('Arabic', { exact: true });
  await expect(arabic).toHaveAttribute('lang', 'ar');
  await page.getByLabel('Category').selectOption('asma');
  expect(await sent(page, '/library/l1', () => button(page, 'Save').click())).toMatchObject({
    name: 'Library item',
    category: 'asma',
  });
  await expect.poll(() => violations(page)).toEqual([]);
});

test('a typo in the banner is fixed in place, seen as visitors see it', async ({ page }) => {
  await mockAdmin(page, {
    api: (path, method) => (method === 'GET' ? adminRead(path) : undefined),
  });
  await openPanel(page);
  await page.goto('/admin/broadcast');
  await button(page, 'Edit').click();
  await page.getByLabel('Banner title').fill('Hello all');
  await expect(page.getByText('9 of 200')).toBeVisible();
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.getByText('Hello all')).toBeVisible();
  await preview.getByRole('button', { name: 'See details' }).click();
  await expect(page.getByRole('dialog', { name: 'Hello all' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect.poll(() => violations(page)).toEqual([]);
  expect(
    await sent(page, '/announcements/a1', () => button(page, 'Save the correction').click())
  ).toEqual({
    title: 'Hello all',
    body: 'World',
    titleBn: null,
    bodyBn: null,
    link: null,
    startsAt: null,
    expiresAt: null,
  });
  await expect(page.getByLabel('Banner title')).toHaveValue('');
  await expect(button(page, 'Publish')).toBeVisible();
});

test('references come 25 at a time', async ({ page }) => {
  await mockAdmin(page, { api: adminRead });
  await openPanel(page);
  await page.goto('/admin/references');
  const cards = page.getByRole('main').getByRole('combobox', { name: /^Manual check for/ });
  await expect(cards).toHaveCount(25);
  const first = await cards.first().getAttribute('aria-label');
  await button(page, 'Next').click();
  await expect(cards.first()).not.toHaveAttribute('aria-label', first!);
  await page.getByRole('combobox', { name: 'Show', exact: true }).selectOption('needs-correction');
  await expect(page.getByText('Nothing here.')).toBeVisible();
});

test('the audit log is narrowed to an action, and opens what it names', async ({ page }) => {
  const entry = {
    _id: '1',
    actorEmail: 'owner@example.test',
    actorRole: 'servant',
    action: 'donation.verify',
    targetType: 'Donation',
    targetId: id('5', 2),
    metadata: { amount: 1500, emailFailed: true },
    createdAt: '2026-12-20T10:00:00.000Z',
  };
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/audit-log') ? [200, { entries: [entry], total: 1 }] : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/audit-log');
  await expect(page.getByText('Amount: 1,500 BDT')).toBeVisible();
  await expect(page.getByText('The email did not go out')).toBeVisible();
  await page.getByLabel('Area').selectOption('sadaqah');
  await page.getByLabel('Action').selectOption('donation.verify');
  await expect(page).toHaveURL(/action=donation\.verify/);
  // An action of another area would only ever find nothing.
  await page.getByLabel('Area').selectOption('users');
  await expect(page.getByLabel('Action')).toHaveValue('');
  await expect.poll(() => violations(page)).toEqual([]);
  await page.getByRole('link', { name: /^Donation #/ }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/sadaqah\\?id=${id('5', 2)}`));
});

test('ops health has one answer, and looks again by itself', async ({ page }) => {
  let broken = false;
  await page.clock.install();
  const calls = await mockAdmin(page, {
    api: (path) => (broken && path.endsWith('/ops/storage') ? [500, {}] : adminRead(path)),
  });
  await openPanel(page);
  await page.goto('/admin/ops-health');
  const status = page.getByRole('region', { name: 'Overall status' });
  await expect(status).toContainText('Everything works');
  await expect(status).toContainText(/Checked at \d/);
  const looks = () => calls.filter((c) => c.endsWith('/ops/health')).length;
  const before = looks();
  await page.clock.runFor(61_000);
  await expect.poll(looks).toBeGreaterThan(before);

  // A check that fails must never look fine.
  broken = true;
  await button(page, 'Refresh').click();
  for (let i = 0; i < 5; i++) await page.clock.runFor(5_000);
  await expect(status).toContainText('Needs a look');
  await expect(status).toContainText('1 of 6 checks could not be loaded.');
});

test('an email is shown as it arrives, sealed off, and tested on oneself', async ({ page }) => {
  await mockAdmin(page, {
    api: (path) =>
      path.endsWith('/email-preview/test')
        ? [200, { ok: true, to: 'servant@example.test' }]
        : adminRead(path),
  });
  await openPanel(page);
  await page.goto('/admin/broadcast');
  await button(page, 'Update emails').click();
  await page.getByLabel('Subject').fill('News');
  await page.getByLabel('Message', { exact: true }).fill('Salam all');
  await button(page, 'Preview and test').click();
  const frame = page.getByTitle('The email as it arrives');
  await expect(frame).toHaveAttribute('sandbox', '');
  await expect(frame.contentFrame().getByText('The email itself')).toBeVisible();
  expect(
    await sent(page, '/email-preview/test', () => button(page, 'Send a test to me').click())
  ).toEqual({ kind: 'update', subject: 'News', body: 'Salam all' });
  await expect(page.getByText('Test sent to servant@example.test.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Salam all');
});
