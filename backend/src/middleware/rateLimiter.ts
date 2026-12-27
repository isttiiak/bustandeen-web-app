import rateLimit from 'express-rate-limit';
import type { Request, Response } from 'express';
import RateLimitHit from '../models/RateLimitHit.js';
import { MongoRateLimitStore } from './mongoRateLimitStore.js';

// In development all requests share localhost IP — disable rate limiting entirely.
// Never on Vercel, whatever NODE_ENV says: a preview or staging deployment with a wrong
// NODE_ENV would otherwise have no limits at all (audit 2026-11-16 P2-9).
const isDev = process.env.NODE_ENV !== 'production' && !process.env.VERCEL;

/** Fired only when a request is actually throttled — see RateLimitHit.ts for
 *  why this is DB-backed instead of reading the limiter's own in-memory
 *  store. Best-effort: never let a logging failure affect the 429 response. */
const makeThrottledHandler =
  (limiterName: string, message: object) => (req: Request, res: Response) => {
    RateLimitHit.create({
      limiterName,
      path: req.path,
      ip: req.ip ?? 'unknown',
      uid: req.user?.uid,
    }).catch((err) => console.error('Failed to write rate-limit hit log:', err));
    res.status(429).json(message);
  };

/** Where a limiter keeps its counts. 'memory' (express-rate-limit's default)
 *  is per serverless instance: fine for high-volume flood guards, where an
 *  approximate per-instance cap is enough and a DB write per request is not.
 *  'shared' (MongoDB, see mongoRateLimitStore.ts) is one count across every
 *  instance: used wherever the cap protects money (AI calls), a public form,
 *  or an expensive/abusable endpoint, so it is actually enforced. */
type CounterStore = 'memory' | 'shared';

const storeFor = (store: CounterStore, limiterName: string) =>
  store === 'shared' ? { store: new MongoRateLimitStore(limiterName) } : {};

const makeLimit = (
  windowMs: number,
  max: number,
  message: object,
  limiterName: string,
  store: CounterStore = 'memory'
) =>
  rateLimit({
    windowMs,
    max: isDev ? 100_000 : max,
    ...storeFor(store, limiterName),
    standardHeaders: true,
    legacyHeaders: false,
    message,
    handler: makeThrottledHandler(limiterName, message),
  });

/** Auth endpoints: brute-force guard — 30 per 15 min per IP */
export const authLimiter = makeLimit(
  15 * 60 * 1000,
  30,
  { ok: false, error: 'Too many requests, please try again later.' },
  'auth'
);

/** General API — 500 per 15 min per IP.
 *  React Query fires several queries on mount (summary, analytics, salat).
 *  100 was too low for normal multi-tab / focus-switching usage. */
export const generalLimiter = makeLimit(
  15 * 60 * 1000,
  500,
  { ok: false, error: 'Too many requests, please try again later.' },
  'general'
);

/** Zikr increment: 300 per minute — allows fast tapping */
export const zikrLimiter = makeLimit(
  60 * 1000,
  300,
  { ok: false, error: 'Too many zikr requests.' },
  'zikr'
);

// ── Per-UID limiters (applied AFTER requireAuth so req.user.uid is set) ──────
// Keying off UID rather than IP prevents a single user from exhausting the
// limit by rotating IPs, and prevents one IP (NAT/proxy) from blocking others.

const makeUidLimit = (
  windowMs: number,
  max: number,
  message: object,
  limiterName: string,
  store: CounterStore = 'shared'
) =>
  rateLimit({
    windowMs,
    max: isDev ? 100_000 : max,
    ...storeFor(store, limiterName),
    keyGenerator: (req: Request) => req.user?.uid ?? req.ip ?? 'unknown',
    // Suppress the IP-fallback validation warning — the IP path is only reached
    // if requireAuth somehow fails before this middleware, which would 401 first.
    validate: { keyGeneratorIpFallback: false },
    standardHeaders: true,
    legacyHeaders: false,
    message,
    handler: makeThrottledHandler(limiterName, message),
  });

/** Zikr/dua suggestions: 5 per day per UID. Each one emails the review inbox
 *  and the requester, so this is also an email-flood guard. Shared (Mongo) so
 *  the count is one across serverless instances. */
export const zikrRequestLimiter = makeUidLimit(
  24 * 60 * 60 * 1000,
  5,
  { ok: false, error: 'You have sent several suggestions today. Please try again tomorrow.' },
  'zikrRequest'
);

/** Friend-connect: 10 per hour per UID — prevents invite-code spam */
export const socialConnectLimiter = makeUidLimit(
  60 * 60 * 1000,
  10,
  { ok: false, error: 'Too many connection attempts. Try again in an hour.' },
  'socialConnect'
);

/** Nudges: 60 attempts per hour per UID. The service enforces the real limits
 *  (7 a day per friend, 5 minutes apart); this only stops hammering. */
export const socialNudgeLimiter = makeUidLimit(
  60 * 60 * 1000,
  60,
  { ok: false, error: 'Too many nudges. Try again later.' },
  'socialNudge'
);

/** Account import: 10 per hour per UID — prevents backup-flood abuse */
export const importLimiter = makeUidLimit(
  60 * 60 * 1000,
  10,
  { ok: false, error: 'Too many import attempts. Try again in an hour.' },
  'import'
);

/** Sadaqah submissions: 5 per hour per IP — the endpoint is unauthenticated
 *  (guests can donate), so this must be IP-keyed rather than UID-keyed. */
export const sadaqahSubmitLimiter = makeLimit(
  60 * 60 * 1000,
  5,
  { ok: false, error: 'Too many donation submissions. Please try again in an hour.' },
  'sadaqahSubmit',
  'shared'
);

/** Backup export: 20 per hour per UID - it reads ~25 collections, so this
 *  keeps a script from hammering it (Backup and Excel each make one call). */
export const dataExportLimiter = makeUidLimit(
  60 * 60 * 1000,
  20,
  { ok: false, error: 'Too many data exports. Try again in an hour.' },
  'dataExport'
);

/** Public receipt-verification lookups (the QR target): 60 per 15 min per IP —
 *  generous for real scans, tight enough that guessing signatures is pointless. */
export const sadaqahVerifyLimiter = makeLimit(
  15 * 60 * 1000,
  60,
  { ok: false, error: 'Too many verification attempts. Please try again later.' },
  'sadaqahVerify',
  'shared'
);

/** A donor's own receipts: 30 per hour per UID - each one draws a PDF. */
export const ownReceiptLimiter = makeUidLimit(
  60 * 60 * 1000,
  30,
  { ok: false, error: 'Too many receipts. Try again in an hour.' },
  'ownReceipt'
);

/** Feedback/contact submissions: own limiter, same shape as
 *  sadaqahSubmitLimiter — a shared instance would conflate two unrelated
 *  quotas (a donor rate-limited on donations shouldn't also be blocked from
 *  sending feedback, and vice versa). */
export const feedbackSubmitLimiter = makeLimit(
  60 * 60 * 1000,
  5,
  { ok: false, error: 'Too many messages sent. Please try again in an hour.' },
  'feedbackSubmit',
  'shared'
);

/** Forgot password (public, sends an email): 5 per hour per IP, and 3 per
 *  hour per email address so nobody can flood one inbox from many IPs. Both
 *  shared (Mongo, keys hashed by the store). The answer is the same whether
 *  or not the account exists. */
const RESET_MESSAGE = {
  ok: false,
  error: 'Too many reset requests. Please try again in an hour.',
};
export const passwordResetIpLimiter = makeLimit(
  60 * 60 * 1000,
  5,
  RESET_MESSAGE,
  'passwordResetIp',
  'shared'
);
/** A shared limiter keyed by the (validated, lower-cased) body.email. */
const makeEmailLimit = (windowMs: number, max: number, message: object, limiterName: string) =>
  rateLimit({
    windowMs,
    max: isDev ? 100_000 : max,
    ...storeFor('shared', limiterName),
    keyGenerator: (req: Request) =>
      String((req.body as { email?: unknown })?.email ?? '').toLowerCase() || 'none',
    validate: { keyGeneratorIpFallback: false },
    standardHeaders: true,
    legacyHeaders: false,
    message,
    handler: makeThrottledHandler(limiterName, message),
  });
export const passwordResetEmailLimiter = makeEmailLimit(
  60 * 60 * 1000,
  3,
  RESET_MESSAGE,
  'passwordResetEmail'
);
/** The same for the admin panel's own "Forgot password?", counted apart. */
export const adminForgotIpLimiter = makeLimit(
  60 * 60 * 1000,
  5,
  RESET_MESSAGE,
  'adminForgotIp',
  'shared'
);
export const adminForgotEmailLimiter = makeEmailLimit(
  60 * 60 * 1000,
  3,
  RESET_MESSAGE,
  'adminForgotEmail'
);

/** Email-first sign-up step 1 (public, sends an email): 5 per hour per IP,
 *  3 per hour per address. Same answer whether or not the email is known. */
const SIGNUP_MESSAGE = {
  ok: false,
  error: 'Too many sign-up requests. Please try again in an hour.',
};
export const signupIpLimiter = makeLimit(60 * 60 * 1000, 5, SIGNUP_MESSAGE, 'signupIp', 'shared');
export const signupEmailLimiter = makeEmailLimit(60 * 60 * 1000, 3, SIGNUP_MESSAGE, 'signupEmail');

/** Resend the verification email: 3 per hour per signed-in user. */
export const verificationEmailLimiter = makeUidLimit(
  60 * 60 * 1000,
  3,
  { ok: false, error: 'Too many emails sent. Please try again in an hour.' },
  'verificationEmail'
);

const ADMIN_SESSION_MESSAGE = {
  ok: false,
  error: 'Too many attempts. Please try again later.',
};

/** Admin session confirm, refused ones only: 20 per 15 min per IP. The panel
 *  asks on every page load and new tab, and admins may share one connection,
 *  so a confirmed session is not counted, nor is an outage (5xx). Firebase
 *  itself throttles password guesses; this just stops someone with an
 *  unrelated Firebase ID token from hammering the AdminAccount lookup. */
export const adminSessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 100_000 : 20,
  ...storeFor('shared', 'adminSession'),
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req: Request, res: Response) =>
    res.statusCode < 400 || res.statusCode >= 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: ADMIN_SESSION_MESSAGE,
  handler: makeThrottledHandler('adminSession', ADMIN_SESSION_MESSAGE),
});

/** Confirmed admin sessions: 200 per 15 min per admin, a flood guard only. */
export const adminSessionUidLimiter = makeUidLimit(
  15 * 60 * 1000,
  200,
  ADMIN_SESSION_MESSAGE,
  'adminSessionUid',
  'memory'
);

/** "My password changed, end my other sign-ins": 10 per 15 min per admin. */
export const adminPasswordChangedLimiter = makeUidLimit(
  15 * 60 * 1000,
  10,
  ADMIN_SESSION_MESSAGE,
  'adminPasswordChanged'
);

/** Admin second-factor codes: 10 per 15 min per admin (uid, set by
 *  requireAdminIdentity before this runs), one count across instances. A
 *  6-digit code has a million values; 10 tries per window keeps guessing
 *  hopeless. Enrolment start/confirm share the count. */
export const adminMfaLimiter = makeUidLimit(
  15 * 60 * 1000,
  10,
  { ok: false, error: 'Too many code attempts. Please wait 15 minutes and try again.' },
  'adminMfa'
);

/** The invitation page (public): 30 per hour per IP. The token cannot be
 *  guessed; this only keeps a flood off the database and Firebase. */
export const adminInviteLimiter = makeLimit(
  60 * 60 * 1000,
  30,
  { ok: false, error: 'Too many tries. Please wait an hour and open the link again.' },
  'adminInvite',
  'shared'
);

/** "Send a test to me": 20 per hour per admin. Each one is a real email. */
export const adminTestEmailLimiter = makeUidLimit(
  60 * 60 * 1000,
  20,
  { ok: false, error: 'Too many test emails. Please wait an hour and try again.' },
  'adminTestEmail'
);

/** Compose email: 30 per hour per admin. More than anyone writes by hand, and
 *  a stop for a stolen session. Many people at once go through update emails. */
export const composeEmailLimiter = makeUidLimit(
  60 * 60 * 1000,
  30,
  { ok: false, error: 'That is 30 emails in an hour. Please wait a while and send it again.' },
  'composeEmail'
);

/** CSP violation reports: 60 per 15 min per IP. Browsers send one report per
 *  violation, so a single misconfigured page can burst; anything beyond this
 *  is noise or abuse. Throttled requests still get a 429 (browsers ignore it). */
/** App error reports: 30 per 15 min per IP (flood guard, per instance). The
 *  app itself sends each distinct error once and at most 10 per page load. */
export const clientErrorLimiter = makeLimit(
  15 * 60 * 1000,
  30,
  { ok: false, error: 'Too many reports.' },
  'clientError'
);

/** Unsubscribe links: 1000 per 15 min per IP. High on purpose: a mail company
 *  sends its users' one-click requests from a few addresses, and the signed
 *  token cannot be guessed. */
export const emailUpdatesLimiter = makeLimit(
  15 * 60 * 1000,
  1000,
  { ok: false, error: 'Too many requests, please try again later.' },
  'emailUpdates'
);

export const cspReportLimiter = makeLimit(
  15 * 60 * 1000,
  60,
  { ok: false, error: 'Too many reports.' },
  'cspReport'
);
