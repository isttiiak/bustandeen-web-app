import type { Reply } from './adminMock.js';

/** Made-up answers for every read of the admin panel, so each screen has
 *  something to show. Unknown paths answer with nothing (the mock's default). */

const d = '2026-12-20T10:00:00.000Z';
const id = (kind: string, n: number) => `${kind}f00000000000000000000${String(n).padStart(2, '0')}`;

const user = (n: number) => ({
  uid: `uid${n}`,
  email: `person${n}@example.test`,
  displayName: `Person ${n}`,
  country: 'BD',
  city: 'Dhaka',
  createdAt: d,
  lastActiveAt: d,
  welcomeEmailSentAt: null,
  disabled: n === 2,
  admin: null,
  totalCount: 1200,
  reengagementEmailCount: 1,
  reengagementEmailSentAt: d,
});
const donation = (n: number, status: string) => ({
  _id: id('5', n),
  donorName: `Donor ${n}`,
  isAnonymous: false,
  email: `donor${n}@example.test`,
  phone: '01700000000',
  amount: 500 * n,
  paymentMethod: 'bkash',
  transactionId: `TRX00${n}`,
  transactionDate: d,
  message: 'A dua please',
  status,
  createdAt: d,
  verifiedAt: status === 'verified' ? d : null,
  verifiedBy: status === 'pending' ? null : 'owner@example.test',
});
const request = (n: number) => ({
  _id: id('6', n),
  name: `Request ${n}`,
  arabic: 'سبحان الله',
  meaning: 'Glory be to Allah',
  source: 'Example source',
  sourceUrl: 'https://example.test/source',
  status: 'pending',
  userEmail: 'person1@example.test',
  createdAt: d,
  wantsAudio: true,
});
const message = (n: number) => ({
  _id: id('7', n),
  name: `Writer ${n}`,
  email: `writer${n}@example.test`,
  message: 'A long message about the app. '.repeat(6),
  category: ['Bug'],
  kind: 'feedback',
  userId: null,
  status: 'open',
  createdAt: d,
});
const list = (n: number) => Array.from({ length: n }, (_, i) => i);
const report = { sinceDay: '2026-12-17', daily: [], top: [] };

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const waiting = (n: number, kind: string, title: string, hours: number) => ({
  id: id('9', n),
  kind,
  title,
  detail: 'A line that says a little more about it, long enough to be cut on a phone',
  createdAt: hoursAgo(hours),
});

const READS: [RegExp, object][] = [
  [
    /\/stats\/queue$/,
    {
      counts: { sadaqah: 1, zikr: 2, feedback: 12 },
      items: [
        waiting(1, 'feedback', 'Feedback: Bug', 101),
        waiting(2, 'sadaqah', 'Donation of ৳1,500', 50),
        waiting(3, 'zikr', 'Zikr request: Ya Latif', 30),
        waiting(4, 'zikr', 'Zikr request: Ya Karim', 5),
        ...list(9).map((i) => waiting(5 + i, 'feedback', 'Contact message', 4)),
      ],
    },
  ],
  [
    /\/stats\/overview$/,
    {
      servant: {
        totalVerifiedAmount: 125000,
        newUsersThisWeek: 9,
        totalUsers: 812,
        recentAuditLog: [
          { actorEmail: 'owner@example.test', action: 'donation.verify', createdAt: hoursAgo(3) },
          { actorEmail: 'ansar@example.test', action: 'feedback.reply', createdAt: hoursAgo(30) },
        ],
        activity: {
          today: 40,
          week: 160,
          month: 300,
          signupsByWeek: [9, 7, 12, 3, 8, 5, 4, 2],
          cameBack: { cohort: 30, returned: 11 },
        },
        deletions: {
          months: [
            { month: '2026-12', byUser: 3, byAdmin: 1 },
            { month: '2026-11', byUser: 2, byAdmin: 0 },
          ],
          total: { byUser: 5, byAdmin: 1 },
          waiting: { byUser: 2, byAdmin: 1 },
        },
      },
    },
  ],
  [
    /\/stats\/daily$/,
    {
      activeSince: '2026-10-01',
      days: list(90).map((i) => ({
        day: new Date(Date.UTC(2026, 8, 26 + i)).toISOString().slice(0, 10),
        active: 20 + (i % 9),
        salat: 10,
        zikr: 8,
        quran: 4,
        fasting: 2,
      })),
    },
  ],
  [/\/users$/, { users: list(25).map(user), total: 812, page: 1, limit: 25 }],
  [/-draft$/, { subject: 'Subject', body: 'Body text', isDuplicate: false }],
  [/\/users\/countries$/, { countries: ['Bangladesh', 'Malaysia'] }],
  [
    /\/users\/[^/]+\/timeline$/,
    {
      events: [
        { kind: 'lastActive', at: d },
        { kind: 'email', email: 'custom', at: d, by: 'owner@example.test' },
        { kind: 'donation', id: id('5', 2), at: d, amount: 1000, status: 'verified' },
        { kind: 'email', email: 'welcome', at: '2026-09-01T10:00:00.000Z', by: null },
        { kind: 'joined', at: '2026-09-01T09:00:00.000Z' },
      ],
    },
  ],
  [/\/users\/[^/]+$/, { user: user(1) }],
  [/\/sadaqah\/pending$/, { donations: [donation(1, 'pending')] }],
  [
    /\/sadaqah\/all$/,
    {
      donations: [donation(2, 'verified'), donation(3, 'rejected')],
      total: 45,
      page: 1,
      limit: 20,
    },
  ],
  [
    /\/sadaqah\/expenses$/,
    { expenses: [{ _id: 'e1', date: d, amount: 900, description: 'Hosting' }] },
  ],
  [
    /\/sadaqah\/quarterly$/,
    {
      quarterlyBreakdown: [
        { quarter: '2026-Q3', received: 1000, spent: 500, notes: '', published: true },
      ],
    },
  ],
  [
    /\/donor-analytics$/,
    {
      topDonors: [
        { email: 'donor1@example.test', donationCount: 3, totalAmount: 1500, isAppUser: true },
      ],
      repeatDonorCount: 1,
      oneOffDonorCount: 4,
      monthlyTrend: [{ month: '2026-12', amount: 600, count: 1 }],
    },
  ],
  [/\/sadaqah\/stats$/, { totalVerifiedAmount: 125000, quarterlyBreakdown: [], donorCount: 4 }],
  [
    /\/zikr-requests\/library$/,
    {
      items: [
        {
          _id: 'l1',
          name: 'Library item',
          arabic: 'سبحان الله',
          meaning: 'Meaning',
          source: 'Example source',
          sourceUrl: 'https://example.test/source',
          category: 'tasbih',
          createdAt: d,
        },
      ],
    },
  ],
  [/\/zikr-requests$/, { requests: [request(1), request(2)], total: 70, page: 1, limit: 50 }],
  [
    /\/mailbox$/,
    {
      messages: [],
      total: 0,
      page: 1,
      limit: 50,
      sync: { enabled: false, configured: false, lastSyncAt: null, lastError: null },
    },
  ],
  [
    /\/reply-templates$/,
    {
      templates: [
        { _id: 't1', title: 'Thanks', en: 'Salam {{name}},\nThank you.', bn: 'সালাম {{name}}' },
      ],
    },
  ],
  [
    /\/email-preview$/,
    { from: 'ansar@example.test', to: 'servant@example.test', html: '<p>The email itself</p>' },
  ],
  [/\/same-sender$/, { messages: [] }],
  [/\/feedback$/, { messages: [1, 2, 3].map(message), total: 3, page: 1, limit: 50 }],
  [/\/mfa-policy$/, { mfaRequired: false, updatedBy: null, updatedAt: null }],
  [
    /\/auth\/account$/,
    {
      account: {
        displayName: 'Istiak',
        createdAt: d,
        mfaEnabled: true,
        backupCodesLeft: 2,
        signIns: [
          { at: hoursAgo(1), browser: 'Chrome', system: 'macOS' },
          { at: hoursAgo(50), browser: 'Safari', system: 'iOS' },
        ],
      },
    },
  ],
  [/\/auth\/email-choices$/, { choices: { digest: true, newDonation: false, opsAlerts: true } }],
  [
    /\/accounts\/invites$/,
    {
      invites: [
        {
          id: 'i1',
          email: 'invited@example.test',
          displayName: 'Bilal',
          ansarDomain: 'sadaqah',
          createdBy: 'servant@example.test',
          createdAt: hoursAgo(60),
          expiresAt: hoursAgo(12),
          expired: true,
        },
      ],
    },
  ],
  [
    /\/accounts$/,
    {
      accounts: [
        { id: '1', email: 'servant@example.test', role: 'servant', ansarDomain: null },
        { id: '2', email: 'ansar@example.test', role: 'ansar', ansarDomain: 'general' },
      ].map((a) => ({ ...a, active: true, createdBy: 'seed', createdAt: d, lastActiveAt: d })),
    },
  ],
  [
    /\/audit-log$/,
    {
      entries: [
        {
          _id: '1',
          actorEmail: 'owner@example.test',
          actorRole: 'servant',
          action: 'donation.verify',
          targetType: 'Donation',
          targetId: '5f00000000000abc123',
          metadata: { amount: 500 },
          createdAt: d,
        },
      ],
      total: 120,
      page: 1,
      limit: 50,
    },
  ],
  [
    /\/ops\/health$/,
    {
      emailSenders: { sadaqah: { configured: true, resolvedUser: 's@example.test' } },
      senderCollisions: [],
      recentEmailFailures: [],
      mongoConnected: true,
      firebaseInitialized: true,
      cronRuns: [
        {
          job: 'email-check',
          name: 'Email login check (daily, 07:00 BD)',
          ok: true,
          detail: 'ansar ok; sadaqah ok; istiak ok',
          ranAt: d,
          lastOkAt: d,
          late: null,
        },
        {
          job: 'database-backup',
          name: 'Database backup (daily, 03:00 BD)',
          ok: true,
          detail: '4200 documents restored, file 3.0 MB, backups repo 90.0 MB.',
          ranAt: d,
          lastOkAt: d,
          late: null,
        },
      ],
    },
  ],
  [/\/rate-limit-hits$/, { hits: [] }],
  [
    /\/ops\/storage$/,
    {
      collections: [],
      otherDatabases: [],
      dataBytes: 1e7,
      indexBytes: 1e6,
      totalBytes: 1.1e7,
      capBytes: 5.4e8,
      usedRatio: 0.02,
      warn: false,
    },
  ],
  [/\/(csp-violations|client-errors)$/, report],
  [
    /\/ops\/server-errors$/,
    {
      sinceDay: '2026-12-14',
      daily: [{ day: '2026-12-19', count: 3 }],
      top: [
        {
          method: 'POST',
          route: '/api/salat/:date',
          status: 500,
          message: 'Connection closed while waiting for an answer of the database',
          where: 'salat.service.ts:120',
          version: '5.238.0',
          count: 3,
          days: 1,
          lastSeen: d,
        },
      ],
      slow: [{ method: 'GET', route: '/api/analytics', count: 4, days: 2, lastSeen: d }],
    },
  ],
  [
    /\/announcements$/,
    {
      announcements: [
        {
          _id: 'a1',
          title: 'Hello',
          body: 'World',
          active: true,
          createdBy: 'owner@example.test',
          createdAt: d,
        },
      ],
    },
  ],
  [/\/moon-sighting$/, { records: [] }],
  [/\/references\/checks$/, { checks: {} }],
  [
    /\/update-emails\/audience$/,
    {
      brothers: 400,
      sisters: 300,
      notSet: 112,
      notSetUsers: [],
      notSetListTruncated: false,
      optedOut: 7,
      trailer: 'Warm regards,\nBustandeen\nNourish Your Deen',
      maxLength: 10_000,
      sender: 'ansar@example.test',
    },
  ],
  [/\/update-emails$/, { campaigns: [] }],
];

export const adminRead = (path: string): Reply | undefined => {
  const hit = READS.find(([pattern]) => pattern.test(path));
  return hit && [200, { ok: true, ...hit[1] }];
};

/** Every screen, with words that are there only once its data has loaded. */
export const SCREENS: [path: string, loaded: string | RegExp][] = [
  ['/admin', 'Who uses the app'],
  ['/admin/users', 'person1@example.test'],
  ['/admin/users/uid1', 'person1@example.test'],
  ['/admin/sadaqah', 'TRX001'],
  ['/admin/zikr-requests', 'Request 1'],
  ['/admin/feedback', /Writer 1/],
  ['/admin/accounts', 'ansar@example.test'],
  ['/admin/account', 'Chrome on macOS'],
  ['/admin/audit-log', 'owner@example.test'],
  ['/admin/ops-health', 'Firebase Admin'],
  ['/admin/broadcast', 'Hello'],
  ['/admin/moon-sighting', /No records yet/],
  ['/admin/references', /references checked by hand/],
  ['/admin/compose-email', /Writer 1/],
];
