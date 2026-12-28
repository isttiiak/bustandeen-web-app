import { readdirSync, readFileSync } from 'node:fs';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import AdminAccount from '../src/models/AdminAccount.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Admin audit 2026-12-24, Q2: who may use each admin write, and which ones ask
// for a recent password. A new write fails this file until it has a row, so
// its rule is always a decision and never an accident.

const MOUNTS = {
  adminAccount: '/accounts',
  adminAnnouncement: '/announcements',
  adminAudit: '/audit-log',
  adminAuth: '/auth',
  adminFeedback: '/feedback',
  adminMailbox: '/feedback/mailbox',
  adminMoonSighting: '/moon-sighting',
  adminOps: '/ops',
  adminReferenceCheck: '/references',
  adminSadaqah: '/sadaqah',
  adminSearch: '/search',
  adminStats: '/stats',
  adminUsers: '/users',
  adminZikr: '/zikr-requests',
  composeEmail: '/compose-email',
  emailPreview: '/email-preview',
  replyTemplate: '/reply-templates',
  updateEmail: '/update-emails',
};

// who: 'servant' only, or the Ansar of that area as well as the Servant.
// The password must have been entered in the last 5 minutes, or 30 (NL8).
const RECENT = 5;
const PUBLISH = 30;
const WRITES = [
  ['PUT /accounts/mfa-policy', 'servant', RECENT],
  ['POST /accounts/invites', 'servant', RECENT],
  ['DELETE /accounts/invites/:id', 'servant'],
  ['PATCH /accounts/:id/name', 'servant'],
  ['PATCH /accounts/:id/active', 'servant', RECENT],
  ['PATCH /accounts/:id/domain', 'servant', RECENT],
  ['POST /accounts/:id/password-reset', 'servant', RECENT],
  ['POST /accounts/:id/mfa-reset', 'servant', RECENT],
  ['POST /announcements', 'general', PUBLISH],
  ['PATCH /announcements/:id', 'general', PUBLISH],
  ['PATCH /announcements/:id/deactivate', 'general'],
  ['POST /feedback/:id/reply', 'general'],
  ['PATCH /feedback/:id/note', 'general'],
  ['PATCH /feedback/:id/archive', 'general'],
  ['PATCH /feedback/:id/mark-replied-external', 'general'],
  ['DELETE /feedback/:id', 'servant', RECENT],
  ['POST /feedback/mailbox/sync', 'servant'],
  ['POST /feedback/mailbox/:id/reply', 'servant'],
  ['PATCH /feedback/mailbox/:id/archive', 'servant'],
  ['PATCH /feedback/mailbox/:id/mark-replied-external', 'servant'],
  ['DELETE /feedback/mailbox/:id', 'servant', RECENT],
  ['POST /moon-sighting', 'general', PUBLISH],
  ['PATCH /moon-sighting/:id/deactivate', 'general', PUBLISH],
  ['PUT /references/checks', 'general'],
  ['DELETE /references/checks/:refId', 'general'],
  ['PATCH /sadaqah/:id/verify', 'sadaqah'],
  ['PATCH /sadaqah/:id/reject', 'sadaqah'],
  ['PATCH /sadaqah/:id/reopen', 'servant'],
  ['DELETE /sadaqah/:id', 'servant', RECENT],
  // Reads only; a POST keeps the donor's address out of the URL.
  ['POST /sadaqah/donor-email-draft', 'servant'],
  ['POST /sadaqah/donor-email-send', 'servant', PUBLISH],
  ['POST /sadaqah/expenses', 'sadaqah'],
  // Files with personal data (N12).
  ['POST /sadaqah/export', 'servant', RECENT],
  ['POST /sadaqah/expenses/export', 'servant', RECENT],
  ['POST /audit-log/export', 'servant', RECENT],
  ['DELETE /sadaqah/expenses/:id', 'servant', RECENT],
  ['POST /sadaqah/quarterly/:quarter/publish', 'servant', PUBLISH],
  ['PATCH /sadaqah/quarterly/:quarter/unpublish', 'servant'],
  ['DELETE /sadaqah/quarterly/:quarter', 'servant', RECENT],
  ['POST /users/welcome-backfill', 'servant', PUBLISH],
  ['POST /users/:uid/welcome-send', 'servant', PUBLISH],
  ['POST /users/:uid/reengagement-send', 'servant', PUBLISH],
  ['POST /users/:uid/custom-email', 'servant', PUBLISH],
  ['POST /users/:uid/disable', 'servant', RECENT],
  ['POST /users/:uid/delete-later', 'servant', RECENT],
  ['POST /users/:uid/keep', 'servant'],
  ['POST /users/:uid/enable', 'servant'],
  ['DELETE /users/:uid', 'servant', RECENT],
  ['POST /zikr-requests/:id/approve', 'general'],
  ['POST /zikr-requests/:id/reject', 'general'],
  ['POST /zikr-requests/:id/reopen', 'servant'],
  ['PATCH /zikr-requests/library/:id', 'servant'],
  ['DELETE /zikr-requests/library/:id', 'servant', RECENT],
  ['PATCH /zikr-requests/library/:id/category', 'servant'],
  ['POST /compose-email/send', 'servant', PUBLISH],
  // The text alone, or an email to the admin's own address.
  ['POST /email-preview', 'general'],
  ['POST /email-preview/test', 'general'],
  ['POST /reply-templates', 'general'],
  ['PUT /reply-templates/:id', 'general'],
  ['DELETE /reply-templates/:id', 'servant'],
  ['POST /update-emails', 'general', RECENT],
  ['POST /update-emails/:id/continue', 'general'],
  ['POST /update-emails/:id/send', 'servant', RECENT],
  ['POST /update-emails/:id/pause', 'general'],
  ['POST /update-emails/:id/resume', 'servant'],
  ['POST /update-emails/:id/cancel', 'general'],
  ['POST /update-emails/:id/retry-failed', 'servant'],
];
// An admin's own sign-in, any role: tested in adminMfa and adminPassword.
const OWN_SESSION = [
  'POST /auth/mfa/enroll/start',
  'POST /auth/mfa/enroll/confirm',
  'POST /auth/mfa/verify',
  'POST /auth/password-changed',
  // Their own emails about the panel: tested in adminAlerts.
  'PATCH /auth/email-choices',
  // My account: tested in adminOwnAccount.
  'POST /auth/mfa/backup-codes',
  'POST /auth/mfa/remove',
  'PATCH /auth/account',
  'POST /auth/sign-out-everywhere',
];
// Without a sign-in, so it must answer everyone the same: tested in adminPassword.
// The invitation's token stands for the sign-in: tested in adminInvite.
const PUBLIC = ['POST /auth/forgot-password', 'POST /auth/invite/open', 'POST /auth/invite/accept'];

const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, minutesAgo) => {
  const auth_time = Math.floor(Date.now() / 1000) - minutesAgo * 60;
  return `${part({ alg: 'none', typ: 'JWT' })}.${part({ uid, auth_time })}.`;
};

// Signed in an hour ago: a valid session, but not a recent password.
const send = (write, admin, minutesAgo = 60) => {
  const [method, path] = write.split(' ');
  const url = path
    .replace(':quarter', '2020-Q1')
    .replace(/:uid|:refId/, 'nobody')
    .replace(':id', '5f0000000000000000000001');
  const req = request(app)[method.toLowerCase()](`/api/admin${url}`);
  return (admin ? req.set('X-Admin-Token', token(admin, minutesAgo)) : req).send({});
};

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'ihsan_test_admin_writes' });
  await AdminAccount.create(
    [
      { role: 'servant' },
      { role: 'ansar', ansarDomain: 'general' },
      { role: 'ansar', ansarDomain: 'sadaqah' },
    ].map((a) => {
      const uid = a.ansarDomain ?? 'servant';
      return { ...a, firebaseUid: uid, email: `${uid}@writes.dev`, createdBy: 'seed' };
    })
  );
});

afterAll(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop();
});

test('every admin write has a row here', async () => {
  const dir = new URL('../src/routes/', import.meta.url);
  const files = readdirSync(dir)
    .filter((f) => /requireAdmin/.test(readFileSync(new URL(f, dir), 'utf8')))
    .map((f) => f.replace('.routes.ts', ''));
  expect(files.sort()).toEqual(Object.keys(MOUNTS).sort());

  const found = [];
  for (const [file, mount] of Object.entries(MOUNTS)) {
    const { default: router } = await import(`../src/routes/${file}.routes.js`);
    for (const { route } of router.stack) {
      if (!route) continue;
      for (const method of new Set(route.stack.map((l) => l.method.toUpperCase()))) {
        if (method !== 'GET')
          found.push(`${method} ${mount}${route.path === '/' ? '' : route.path}`);
      }
    }
  }
  expect(found.sort()).toEqual([...WRITES.map(([w]) => w), ...OWN_SESSION, ...PUBLIC].sort());
});

test.each(WRITES)('%s: %s', async (write, who, recent = 0) => {
  expect((await send(write)).status).toBe(401);
  for (const admin of ['general', 'sadaqah', 'servant']) {
    const res = await send(write, admin);
    const allowed = admin === 'servant' || admin === who;
    const refusal = allowed ? (recent ? 'admin_reauth_required' : null) : 'refused';
    const got = ['servant_only', 'wrong_domain'].includes(res.body.error)
      ? 'refused'
      : res.body.error === 'admin_reauth_required'
        ? 'admin_reauth_required'
        : null;
    expect([admin, got]).toEqual([admin, refusal]);
    if (refusal) expect(res.status).toBe(refusal === 'refused' ? 403 : 401);
    else expect(res.status).not.toBe(401);
  }
  if (recent) {
    const error = async (minutes) => (await send(write, 'servant', minutes)).body.error;
    expect(await error(recent + 1)).toBe('admin_reauth_required');
    expect(await error(recent - 1)).not.toBe('admin_reauth_required');
  }
});
