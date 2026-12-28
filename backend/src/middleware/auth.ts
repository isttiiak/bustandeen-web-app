import { Request, Response, NextFunction } from 'express';
import {
  verifyFirebaseToken,
  isFirebaseInitialized,
  decodeUnverifiedJwt,
} from '../config/firebaseAdmin.js';
import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';
import { checkMfaProof } from '../utils/adminMfaProof.js';
import { isAdminMfaRequired } from '../services/adminSetting.service.js';
import { recordSignIn, relinkAdmin } from '../services/adminSignIn.service.js';
import { logServerError } from '../lib/logger.js';

type AdminMfaState = 'ok' | 'verify' | 'enroll';

const headerValue = (h: string | string[] | undefined): string | undefined =>
  Array.isArray(h) ? h[0] : h;
import User from '../models/User.js';

/**
 * Whether the dev-bypass auth path may run at all. Requires BOTH an explicit
 * opt-in (DEV_AUTH_BYPASS=1) AND that this isn't NODE_ENV=production, but
 * NODE_ENV is just a string env var a misconfigured preview/staging deploy
 * could fail to set correctly — `VERCEL` is set automatically by Vercel on
 * every deployed environment (prod, preview, branch), so it's a second,
 * independent signal that can't be defeated by the same misconfiguration.
 */
export const devAuthBypassAllowed = (): boolean =>
  process.env.NODE_ENV !== 'production' &&
  process.env.DEV_AUTH_BYPASS === '1' &&
  !process.env.VERCEL;

/**
 * A single indexed, projection-only lookup (User.uid is unique-indexed) —
 * runs on every authenticated request, which is a real but small added cost
 * accepted deliberately so a Servant-disabled account is actually locked out
 * everywhere, not just wherever a developer remembered to add the check.
 * Returns null (never blocks) when no User doc exists yet — a brand-new
 * sign-in's first-ever call may race ahead of /api/auth/verify's upsert, and
 * "not yet provisioned" must never be confused with "disabled".
 */
const accountRefusal = async (uid: string, allowClosed: boolean): Promise<string | null> => {
  const user = await User.findOne({ uid }).select('disabled deleteAfter').lean();
  if (user?.disabled === true) return 'account_disabled';
  // Its owner or an admin deleted it; the data waits for its day (accountDeletion.service.ts).
  if (user?.deleteAfter && !allowClosed) return 'account_closed';
  return null;
};

/**
 * An email/password account whose address was never confirmed. Since
 * email-first sign-up (v5.156.0) new accounts are created verified; this
 * catches older ones (and anything made around the sign-up flow). Google
 * and other providers carry a verified email already.
 */
export const isUnverifiedPasswordAccount = (decoded: {
  email?: string;
  email_verified?: boolean;
  firebase?: { sign_in_provider?: string };
}): boolean =>
  !!decoded.email &&
  decoded.email_verified !== true &&
  decoded.firebase?.sign_in_provider === 'password';

type AuthResult = { user: Request['user'] } | { status: number; error: string };

/** What a route lets through that others refuse. */
interface AuthAllowances {
  allowUnverified?: boolean;
  allowClosed?: boolean;
}

/** Who a request's Bearer token belongs to, or why it cannot be accepted. */
const authenticate = async (
  req: Request,
  { allowUnverified = false, allowClosed = false }: AuthAllowances = {}
): Promise<AuthResult> => {
  try {
    const authHeader = req.headers.authorization ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return { status: 401, error: 'Missing Bearer token' };

    if (isFirebaseInitialized()) {
      const decoded = await verifyFirebaseToken(token);
      if (!allowUnverified && isUnverifiedPasswordAccount(decoded)) {
        return { status: 403, error: 'email_not_verified' };
      }
      const refusal = await accountRefusal(decoded.uid, allowClosed);
      if (refusal) return { status: 403, error: refusal };
      return { user: { ...(decoded as Record<string, unknown>), uid: decoded.uid } };
    }

    // Dev bypass: only in non-production environments
    if (devAuthBypassAllowed()) {
      const payload = decodeUnverifiedJwt(token);
      // The unverified token is the request's own text: its uid must be a plain,
      // non-empty string. An object such as {"$ne": null} would otherwise reach every
      // query as a MongoDB operator (CodeQL js/sql-injection, triage 2026-11-28).
      const uid = payload?.['uid'];
      if (typeof uid !== 'string' || !uid) return { status: 401, error: 'Invalid token' };
      const refusal = await accountRefusal(uid, allowClosed);
      if (refusal) return { status: 403, error: refusal };
      // uid last, so nothing else in the token can replace it.
      return { user: { ...payload, uid } };
    }

    return { status: 500, error: 'Auth not configured' };
  } catch {
    return { status: 401, error: 'Unauthorized' };
  }
};

const makeRequireAuth =
  (allow: AuthAllowances = {}) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const result = await authenticate(req, allow);
    if ('error' in result) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }
    req.user = result.user;
    next();
  };

/** For a public route that offers a signed-in person something extra: the uid,
 *  or null. It never refuses the request, so it must never guard anything. */
export const signedInUid = async (req: Request): Promise<string | null> => {
  const result = await authenticate(req);
  return 'user' in result ? result.user.uid : null;
};

/** Every protected route: a signed-in user with a confirmed email. */
export const requireAuth = makeRequireAuth();

/** Only for what an unconfirmed account may still do: resend the
 *  confirmation email and delete itself. */
export const requireAuthAllowUnverified = makeRequireAuth({ allowUnverified: true });

/** Only for bringing back an account that is waiting to be deleted. */
export const requireAuthAllowClosed = makeRequireAuth({ allowClosed: true });

const REAUTH_MAX_AGE_SECONDS = 5 * 60;
/** For what an admin does several times in a row, such as writing emails. */
const ADMIN_PUBLISH_MAX_AGE_SECONDS = 30 * 60;

/** An admin signs in again after this long, whatever they are doing. The
 *  panel keeps its Firebase sign-in on the device, so without a limit a
 *  left-open or stolen browser would stay in the panel indefinitely. */
const ADMIN_SESSION_MAX_SECONDS = 12 * 60 * 60;

/**
 * Comma-separated ADMIN_EMAILS allowlist — used ONLY to set `isAdmin` on a
 * normal Firebase user's own profile response, purely so the main app's
 * Navbar can show a convenience "Admin" link. Grants no API access on its
 * own and has nothing to do with the admin panel's real gate: that's
 * requireAdminAuth/AdminAccount below, a completely separate identity and
 * role system from a user's regular app account.
 */
export const isAdminEmail = (email: string | null | undefined): boolean => {
  if (typeof email !== 'string' || !email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
};

/**
 * The ONLY gate on every /api/admin/* route. Verifies a real Firebase ID
 * token (sent via X-Admin-Token — a separate header from the app's own
 * Authorization header, since a signed-in regular user browsing into /admin
 * must not have their normal-account token silently treated as an admin
 * credential, and vice versa) and then requires a matching, active row in
 * AdminAccount. Firebase alone only proves WHO signed in; AdminAccount is
 * the sole source of truth for WHETHER that identity is an admin and WHICH
 * role it holds — deactivating a row here revokes access immediately, even
 * though the person's Firebase ID token itself stays valid until it expires.
 *
 * Same dev-bypass shape as requireAuth above (only reachable when Firebase
 * Admin isn't configured AND DEV_AUTH_BYPASS=1 outside production) so tests
 * can exercise the admin panel without a real Firebase project — the
 * AdminAccount lookup still has to succeed either way, so a bypass token
 * alone is never sufficient.
 *
 * Sets both req.admin (the real shape) and req.user (uid/email only, so
 * existing controller code that reads req.user.email for reviewedBy/
 * verifiedBy needs no changes).
 */
/**
 * Why Firebase refused an admin token. 'ended': a real sign-in that is over (revoked by a
 * password reset, or expired). 'invalid': not a usable admin sign-in. 'unavailable': the token
 * could not be checked at all, which says nothing about the admin and must never sign them out.
 */
export const adminTokenProblem = (err: unknown): 'ended' | 'invalid' | 'unavailable' => {
  const { code, message } = (err ?? {}) as { code?: string; message?: string };
  if (code === 'auth/id-token-revoked' || code === 'auth/id-token-expired') return 'ended';
  if (code === 'auth/user-disabled' || code === 'auth/user-not-found') return 'invalid';
  // Firebase Admin reports a failed download of Google's public keys as a bad argument too.
  if (code === 'auth/argument-error' && !/fetching public keys/i.test(message ?? '')) {
    return 'invalid';
  }
  return 'unavailable';
};

/** The database or Firebase did not answer: 503, so the panel keeps the admin signed in. */
const adminUnavailable = (err: unknown, req: Request, res: Response): void => {
  logServerError(err instanceof Error ? err : new Error(String(err)), req, 503);
  res.status(503).json({ ok: false, error: 'admin_unavailable' });
};

const makeRequireAdminAuth =
  (requireMfa: boolean) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = headerValue(req.headers['x-admin-token']);
      if (!token) {
        res.status(401).json({ ok: false, error: 'admin_session_required' });
        return;
      }

      let uid: string;
      let verifiedEmail: string | undefined;
      let authTime: number | undefined;
      if (isFirebaseInitialized()) {
        // The admin panel is small and powerful: a revoked admin sign-in stops at once.
        let decoded;
        try {
          decoded = await verifyFirebaseToken(token, true);
        } catch (err) {
          const problem = adminTokenProblem(err);
          if (problem === 'unavailable') {
            adminUnavailable(err, req, res);
            return;
          }
          res.status(401).json({
            ok: false,
            error: problem === 'ended' ? 'admin_session_expired' : 'admin_session_required',
          });
          return;
        }
        uid = decoded.uid;
        authTime = decoded.auth_time;
        if (decoded.email && decoded.email_verified) verifiedEmail = decoded.email.toLowerCase();
      } else if (devAuthBypassAllowed()) {
        const payload = decodeUnverifiedJwt(token);
        if (typeof payload?.['uid'] !== 'string') {
          res.status(401).json({ ok: false, error: 'admin_session_required' });
          return;
        }
        uid = payload['uid'];
        if (typeof payload['auth_time'] === 'number') authTime = payload['auth_time'];
      } else {
        res.status(500).json({ ok: false, error: 'Auth not configured' });
        return;
      }

      let account: IAdminAccount | null = await AdminAccount.findOne({
        firebaseUid: uid,
        active: true,
      });

      // Self-heal a stale link (see relinkAdmin). `verifiedEmail` only comes from
      // a Firebase-verified, email_verified token, never from the dev bypass.
      if (!account && verifiedEmail) {
        account = await relinkAdmin(verifiedEmail, uid, authTime, req.headers['user-agent']);
      }

      if (!account) {
        res.status(401).json({ ok: false, error: 'admin_session_required' });
        return;
      }
      // A sign-in from before the account became an admin (or before its
      // sessions were last ended), or older than ADMIN_SESSION_MAX_SECONDS,
      // never counts. A token without auth_time (a
      // dev-bypass token that leaves it out) skips the check.
      if (
        authTime !== undefined &&
        ((account.sessionsValidAfter && authTime * 1000 < account.sessionsValidAfter.getTime()) ||
          Date.now() / 1000 - authTime > ADMIN_SESSION_MAX_SECONDS)
      ) {
        res.status(401).json({ ok: false, error: 'admin_session_expired' });
        return;
      }
      // Second factor (T1.4): while the Servant's switch is on, every admin
      // route needs a valid X-Admin-MFA proof except the few that exist to
      // get one (requireAdminIdentity). Switched off: password only.
      const mfaRequired = await isAdminMfaRequired();
      const mfa: AdminMfaState = !mfaRequired
        ? 'ok'
        : !account.totpSecretEnc
          ? 'enroll'
          : checkMfaProof(headerValue(req.headers['x-admin-mfa']), {
                uid,
                mfaVersion: account.mfaVersion ?? 0,
                maxAgeSeconds: ADMIN_SESSION_MAX_SECONDS,
                notBefore: account.sessionsValidAfter,
              })
            ? 'ok'
            : 'verify';
      await recordSignIn(account, {
        authTime,
        userAgent: req.headers['user-agent'],
        codeNeeded: mfa !== 'ok',
      });
      if (requireMfa && mfa !== 'ok') {
        res.status(403).json({ ok: false, error: 'mfa_required', mfa });
        return;
      }
      req.admin = {
        uid,
        email: account.email,
        role: account.role,
        ansarDomain: account.ansarDomain,
        authTime,
        mfa,
        mfaRequired,
        mfaEnrolled: !!account.totpSecretEnc,
      };
      req.user = { uid, email: account.email, isOwner: account.role === 'servant' };
    } catch (err) {
      adminUnavailable(err, req, res);
      return;
    }
    next();
  };

export const requireAdminAuth = makeRequireAdminAuth(true);

/**
 * requireAdminAuth without the second-factor check, for the routes that
 * report the session's MFA state and let an admin enrol or enter a code.
 * Never use it on a route that reads or changes data.
 */
export const requireAdminIdentity = makeRequireAdminAuth(false);

/**
 * Servant-only tier — delete, financial-record edits, bulk/override
 * operations, user-list access, and managing AdminAccount itself (adding or
 * deactivating an Ansar). The day-to-day review workflow (verify/reject a
 * donation, approve/reject a zikr request) stays open to every admin, since
 * that's the actual job an Ansar does; this only covers actions explicitly
 * scoped to the Servant. Must run after requireAdminAuth.
 */
export const requireServant = (req: Request, res: Response, next: NextFunction): void => {
  if (req.admin?.role !== 'servant') {
    res.status(403).json({ ok: false, error: 'servant_only' });
    return;
  }
  next();
};

/**
 * Scopes an Ansar to exactly one operational area (sadaqah review vs.
 * everything else) — the Servant bypasses this entirely, since the Servant's
 * whole point is unrestricted access. Must run after requireAdminAuth. Apply
 * this to any admin route file that isn't already Servant-only, so a future
 * non-sadaqah, non-account-management admin surface follows the same
 * 'general' convention as adminZikr.routes.ts.
 */
export const requireDomain =
  (domain: 'sadaqah' | 'general') =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (req.admin?.role === 'servant') return next();
    if (req.admin?.ansarDomain !== domain) {
      res.status(403).json({ ok: false, error: 'wrong_domain' });
      return;
    }
    next();
  };

/**
 * Admin-panel twin of requireRecentAuth below, for actions that cannot be
 * taken back or that reach far (delete anything, disable a user, add or change
 * an admin, start an email to many people; the full list is in
 * tests/adminWriteAccess.e2e.test.js): the admin must have entered their
 * password in the last few minutes. The panel answers
 * `admin_reauth_required` with a password prompt and repeats the request.
 * A token without auth_time (dev bypass) passes, like requireRecentAuth.
 * Must run after requireAdminAuth.
 */
const requirePasswordWithin =
  (seconds: number) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const authTime = req.admin?.authTime;
    if (authTime !== undefined && Date.now() / 1000 - authTime > seconds) {
      res.status(401).json({ ok: false, error: 'admin_reauth_required' });
      return;
    }
    next();
  };

export const requireAdminRecentAuth = requirePasswordWithin(REAUTH_MAX_AGE_SECONDS);

/**
 * The same with half an hour, for what goes out in Bustandeen's name and
 * cannot be called back: an email to a person, a banner, a moon record, a
 * published quarter (NL8). A panel left open is not enough for these, but
 * writing five emails should not ask five times.
 */
export const requireAdminPublishAuth = requirePasswordWithin(ADMIN_PUBLISH_MAX_AGE_SECONDS);

/**
 * For the account-level actions (export everything, restore a backup, delete the account, change
 * a linked sign-in): the sign-in must not have been revoked (password reset, "sign out
 * everywhere", account switched off). A token stays valid for up to an hour after that, which is
 * fine for reading today's page but not for these. Everyday requests skip the check: it is an
 * extra call to Firebase. Run after requireAuth. Audit 2026-11-16 P2-9.
 */
export const requireNotRevoked = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Dev-bypass tokens (no Firebase) cannot be revoked.
  if (!isFirebaseInitialized()) return next();
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    await verifyFirebaseToken(token, true);
    next();
  } catch (err) {
    const code = (err as { code?: string }).code ?? '';
    if (code === 'auth/id-token-revoked' || code === 'auth/user-disabled') {
      res.status(401).json({
        ok: false,
        error: 'session_revoked',
        message: 'Your sign-in has ended. Please sign in again.',
      });
      return;
    }
    // Firebase could not be asked, or the token is no good: do not sign anyone out for that.
    const tokenProblem = code.startsWith('auth/') && code !== 'auth/internal-error';
    res
      .status(tokenProblem ? 401 : 503)
      .json({ ok: false, error: tokenProblem ? 'Invalid token' : 'Please try again in a moment.' });
  }
};

/**
 * Gate for irreversible operations (account deletion): rejects unless the
 * caller's Firebase ID token was minted from an authentication within the
 * last few minutes, via the token's `auth_time` claim. This is the
 * server-side half of the client's re-auth prompt (Settings.tsx) — it stops
 * a stolen/replayed bearer token from performing the action even if it's
 * still otherwise valid, since a long-lived session token's `auth_time`
 * reflects the ORIGINAL sign-in, not when it was last refreshed.
 *
 * `auth_time` is only present on tokens Firebase Admin actually verified —
 * dev-bypass tokens (no Firebase project configured) don't carry it, so this
 * is a no-op there, matching the rest of the dev-bypass auth path.
 */
export const requireRecentAuth = (req: Request, res: Response, next: NextFunction): void => {
  const authTime = req.user?.['auth_time'];
  if (typeof authTime === 'number') {
    const ageSeconds = Date.now() / 1000 - authTime;
    if (ageSeconds > REAUTH_MAX_AGE_SECONDS) {
      res.status(401).json({
        ok: false,
        error: 'reauth_required',
        message: 'Please re-authenticate to continue.',
      });
      return;
    }
  }
  next();
};
