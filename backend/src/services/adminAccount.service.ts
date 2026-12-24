import admin from 'firebase-admin';
import { brandedActionLink } from '../utils/authActionLink.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import AdminAccount, { AdminRole, AnsarDomain, IAdminAccount } from '../models/AdminAccount.js';
import { isFirebaseInitialized } from '../config/firebaseAdmin.js';
import { sendMail } from './email.service.js';
import { escapeHtml } from './sadaqahEmail.templates.js';

export class AdminAccountError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const SIGN_INS_SHOWN = 20;

let bootstrapAttempted = false;

/** The slice of firebase-admin's Auth that linkFirebaseUser needs, so the
 *  decision can be tested with a fake. */
export interface FirebaseAuthLike {
  getUserByEmail(email: string): Promise<{ uid: string; emailVerified: boolean }>;
  createUser(props: {
    email: string;
    password: string;
    displayName?: string;
    emailVerified: boolean;
  }): Promise<{ uid: string }>;
  updateUser(
    uid: string,
    props: { password: string; emailVerified: boolean; displayName?: string }
  ): Promise<unknown>;
  revokeRefreshTokens(uid: string): Promise<void>;
}

/** How the Firebase side of a new admin was set up. */
export type FirebaseLink = 'created' | 'linked' | 'reclaimed';

const isUserNotFound = (err: unknown): boolean =>
  (err as { code?: string })?.code === 'auth/user-not-found';

/**
 * Finds or creates the Firebase account behind a new admin.
 *
 * - No account for the email: create one with the given password ('created').
 * - An email-verified account: its owner proved the address, so it is linked
 *   as is and keeps its own password ('linked').
 * - An account that never verified the email: anyone can sign up in the app
 *   with an address they don't own, so linking it would hand the panel to
 *   whoever registered it first. Its password is replaced with the one the
 *   Servant chose, the email is marked verified and its sessions are revoked
 *   ('reclaimed').
 *
 * Throws on any lookup error other than "not found"; never guesses.
 */
export const linkFirebaseUser = async (
  auth: FirebaseAuthLike,
  input: { email: string; password?: string; displayName?: string }
): Promise<{ uid: string; link: FirebaseLink }> => {
  let existing: { uid: string; emailVerified: boolean } | null = null;
  try {
    existing = await auth.getUserByEmail(input.email);
  } catch (err) {
    if (!isUserNotFound(err)) throw err;
  }

  if (!existing) {
    if (!input.password) {
      throw new AdminAccountError('A password is needed to create this account', 400);
    }
    const created = await auth.createUser({
      email: input.email,
      password: input.password,
      displayName: input.displayName,
      emailVerified: true,
    });
    return { uid: created.uid, link: 'created' };
  }

  if (existing.emailVerified) return { uid: existing.uid, link: 'linked' };

  if (!input.password) {
    throw new AdminAccountError(
      'This email has an unverified account; a password is needed to take it over',
      409
    );
  }
  await auth.updateUser(existing.uid, {
    password: input.password,
    emailVerified: true,
    ...(input.displayName ? { displayName: input.displayName } : {}),
  });
  await auth.revokeRefreshTokens(existing.uid);
  return { uid: existing.uid, link: 'reclaimed' };
};

/**
 * Ensures the initial Servant and (optionally) first Ansar exist as
 * AdminAccount rows, so a fresh deploy has a working admin login without any
 * manual DB step. Idempotent in two ways: a process-level flag skips repeat
 * work on a warm serverless instance (called on every request there, see
 * api/index.ts), and per-email the AdminAccount lookup means an email
 * already registered is left untouched — in particular this NEVER resets an
 * existing account's password, only creates the Firebase user + AdminAccount
 * row the very first time. Every admin added after this initial pair goes
 * through the Servant-only "add Ansar" flow below, never through env vars.
 */
export const bootstrapAdminAccounts = async (): Promise<void> => {
  if (bootstrapAttempted || !isFirebaseInitialized()) return;
  bootstrapAttempted = true;

  const candidates: {
    email?: string;
    password?: string;
    role: AdminRole;
    ansarDomain: AnsarDomain | null;
  }[] = [
    {
      email: process.env.SERVANT_EMAIL,
      password: process.env.SERVANT_BOOTSTRAP_PASSWORD,
      role: 'servant',
      ansarDomain: null,
    },
    {
      // The original single Ansar — its real-world job has always been the
      // "everything except sadaqah" queue (it's the default
      // ZIKR_REQUEST_REVIEW_EMAIL), so it bootstraps straight into 'general'.
      // sadaqah@bustandeen.com is a separate account added later via the
      // Servant-only "add Ansar" UI, never through env vars.
      email: process.env.ANSAR_EMAIL,
      password: process.env.ANSAR_BOOTSTRAP_PASSWORD,
      role: 'ansar',
      ansarDomain: 'general',
    },
  ];

  for (const { email, password, role, ansarDomain } of candidates) {
    if (!email) continue;
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await AdminAccount.findOne({ email: normalizedEmail });
    if (existing) {
      // The env password only matters for the very first run; left in place
      // it is a standing copy of an admin credential (audit SEC-03).
      if (password) {
        console.warn(
          `[adminAccount] ${role.toUpperCase()}_BOOTSTRAP_PASSWORD is still set although ${normalizedEmail} exists. Delete it from the environment (Vercel).`
        );
      }
      continue;
    }

    try {
      let linked: { uid: string; link: FirebaseLink };
      try {
        linked = await linkFirebaseUser(admin.auth(), { email: normalizedEmail, password });
      } catch (err) {
        if (err instanceof AdminAccountError) {
          console.warn(`[adminAccount] Skipping bootstrap for ${normalizedEmail}: ${err.message}.`);
          continue;
        }
        throw err;
      }

      await AdminAccount.create({
        firebaseUid: linked.uid,
        email: normalizedEmail,
        role,
        ansarDomain,
        active: true,
        createdBy: 'bootstrap',
        sessionsValidAfter: new Date(),
      });
      console.warn(`[adminAccount] Bootstrapped ${role} account: ${normalizedEmail}`);
    } catch (err) {
      console.error(`[adminAccount] Failed to bootstrap ${normalizedEmail}:`, err);
    }
  }
};

let ansarDomainBackfillAttempted = false;

/**
 * One-time migration for accounts created before ansarDomain existed: any
 * pre-existing 'ansar' row with no domain set is the original
 * ansar@bustandeen.com, whose real job has always been "everything except
 * sadaqah" — see the bootstrap comment above. Must complete before
 * requireDomain starts enforcing scoping, otherwise that account would fail
 * every domain check. Idempotent the same way bootstrapAdminAccounts is (a
 * process-level flag on warm instances; the $set below is also a no-op once
 * every row already has a domain).
 */
export const backfillAnsarDomains = async (): Promise<void> => {
  if (ansarDomainBackfillAttempted) return;
  ansarDomainBackfillAttempted = true;
  try {
    const result = await AdminAccount.updateMany(
      { role: 'ansar', ansarDomain: null },
      { $set: { ansarDomain: 'general' } }
    );
    if (result.modifiedCount > 0) {
      console.warn(
        `[adminAccount] Backfilled ansarDomain:'general' on ${result.modifiedCount} account(s)`
      );
    }
  } catch (err) {
    console.error('[adminAccount] Failed to backfill ansarDomain', err);
  }
};

export const listAdminAccounts = async (): Promise<IAdminAccount[]> =>
  AdminAccount.find().sort({ createdAt: 1 });

/** The name shown to the other admins. */
const rename = async (account: IAdminAccount | null, name: string): Promise<IAdminAccount> => {
  if (!account) throw new AdminAccountError('Admin account not found', 404);
  account.displayName = name;
  await account.save();
  return account;
};
/** Servant-only: any admin's name. */
export const renameAdminAccount = async (id: string, name: string): Promise<IAdminAccount> =>
  rename(await AdminAccount.findById(id), name);
/** An admin's own name. */
export const renameSelf = async (firebaseUid: string, name: string): Promise<IAdminAccount> =>
  rename(await AdminAccount.findOne({ firebaseUid }), name);

/** "My account": what an admin may know about their own sign-in. */
export const getOwnAccount = async (firebaseUid: string) => {
  const account = await AdminAccount.findOne({ firebaseUid });
  if (!account) throw new AdminAccountError('Admin account not found', 404);
  const signIns = await AdminAuditLog.find({ actorEmail: account.email, action: 'account.signIn' })
    .sort({ createdAt: -1 })
    .limit(SIGN_INS_SHOWN)
    .select('createdAt metadata')
    .lean();
  return {
    displayName: account.displayName ?? null,
    createdAt: account.createdAt,
    mfaEnabled: !!account.totpSecretEnc,
    backupCodesLeft: account.backupCodeHashes?.length ?? 0,
    signIns: signIns.map((s) => ({
      at: s.createdAt,
      browser: String(s.metadata?.browser ?? 'Unknown'),
      system: String(s.metadata?.system ?? 'Unknown'),
    })),
  };
};

/**
 * Servant-only — reassigns an existing Ansar to a different operational area
 * (e.g. sadaqah → general or vice versa). Never valid for a 'servant' row
 * (the Servant always bypasses domain scoping entirely, so it has no
 * meaningful domain to set) — enforced here rather than trusting the caller.
 */
export const setAdminAccountDomain = async (
  id: string,
  ansarDomain: AnsarDomain
): Promise<IAdminAccount> => {
  const account = await AdminAccount.findById(id);
  if (!account) throw new AdminAccountError('Admin account not found', 404);
  if (account.role !== 'ansar') {
    throw new AdminAccountError('Only an Ansar account has a reassignable domain', 400);
  }
  account.ansarDomain = ansarDomain;
  await account.save();
  return account;
};

/**
 * Activate/deactivate — the normal way to remove an Ansar's access. Does not
 * delete the Firebase account itself (nothing else in the app depends on
 * that identity, but there's no reason to destroy it either); it just stops
 * requireAdminAuth from accepting this uid.
 */
export const setAdminAccountActive = async (
  id: string,
  active: boolean,
  actingServantEmail: string
): Promise<IAdminAccount> => {
  const account = await AdminAccount.findById(id);
  if (!account) throw new AdminAccountError('Admin account not found', 404);
  if (account.role === 'servant' && account.email === actingServantEmail && !active) {
    throw new AdminAccountError('You cannot deactivate your own account', 400);
  }
  account.active = active;
  // Coming back after a deactivation: a sign-in from before it never counts.
  if (active) account.sessionsValidAfter = new Date();
  await account.save();
  return account;
};

/**
 * After an admin changed their own password in the panel, or signed out
 * everywhere (then without `authTimeSeconds`): sign-ins from
 * before this one stop working (Firebase ends the other devices' refresh
 * tokens, this also covers ID tokens they still hold for up to an hour).
 * `authTimeSeconds` is the current token's sign-in, so this session stays.
 */
export const endOtherSessions = async (
  firebaseUid: string,
  authTimeSeconds: number | undefined
): Promise<void> => {
  const after = authTimeSeconds !== undefined ? new Date(authTimeSeconds * 1000) : new Date();
  await AdminAccount.updateOne({ firebaseUid }, { $set: { sessionsValidAfter: after } });
};

/** The link-generating slice of firebase-admin's Auth (faked in tests). */
export interface PasswordResetLinker {
  generatePasswordResetLink(email: string): Promise<string>;
  getUserByEmail(email: string): Promise<{ disabled: boolean }>;
}

/** Admin reset links open the branded page and return to the admin sign-in. */
export const brandedAdminResetLink = (firebaseLink: string): string =>
  brandedActionLink(firebaseLink, 'resetPassword', 'admin');

/** Firebase's default reset-link lifetime (Authentication > Templates). */
const LINK_LIFETIME = 'The link works once and expires within 1 hour.';
const RESET_NOTES = {
  servant: {
    expired: `${LINK_LIFETIME} If it has expired, ask Istiak to send a new one.`,
    ignore: 'If you did not expect this, just ignore it and tell Istiak.',
  },
  self: {
    expired: `${LINK_LIFETIME} If it has expired, use "Forgot password?" on the admin sign-in page again.`,
    ignore:
      'If you did not ask for this, ignore it and tell Istiak. Your password has not been changed.',
  },
};

/**
 * Servant-only: emails an admin a Firebase password-reset link, for an Ansar
 * who forgot their password or still uses the temporary one. Sent from the
 * Servant's own address so it is clearly a person, not an automated mail.
 */
export const sendAdminPasswordReset = async (
  id: string,
  linker: PasswordResetLinker | null = defaultResetLinker()
): Promise<IAdminAccount> => {
  const account = await AdminAccount.findById(id);
  if (!account) throw new AdminAccountError('Admin account not found', 404);
  if (!account.active) {
    throw new AdminAccountError('Reactivate this account before resetting its password', 400);
  }
  await mailResetLink(account, RESET_NOTES.servant, linker);
  return account;
};

export interface ForgotPasswordOutcome {
  account: IAdminAccount;
  /** Why no email went out, for the audit log; null when it did. */
  problem: string | null;
}

/**
 * "Forgot password?" on the admin sign-in page: emails the link when the
 * address belongs to an active admin. It never throws for one address and not
 * for another, so the caller can answer everyone the same. Null: no such admin.
 */
export const requestAdminPasswordReset = async (
  email: string,
  linker: PasswordResetLinker | null = defaultResetLinker()
): Promise<ForgotPasswordOutcome | null> => {
  // $eq: this comes from someone who is not signed in, so it can only ever be a value.
  const account = await AdminAccount.findOne({ email: { $eq: email }, active: true });
  if (!account) return null;
  try {
    await mailResetLink(account, RESET_NOTES.self, linker);
    return { account, problem: null };
  } catch (err) {
    if (err instanceof AdminAccountError) return { account, problem: err.message };
    console.error('Admin password reset link failed:', err);
    return { account, problem: 'The link could not be created' };
  }
};

const defaultResetLinker = (): PasswordResetLinker | null =>
  isFirebaseInitialized() ? admin.auth() : null;

async function mailResetLink(
  account: IAdminAccount,
  notes: { expired: string; ignore: string },
  linker: PasswordResetLinker | null
): Promise<void> {
  if (!linker) throw new AdminAccountError('Password reset is not configured here', 503);

  // A login switched off in the Firebase console still gets a link, but
  // saving the new password then fails with "expired or already used".
  const login = await linker.getUserByEmail(account.email).catch(() => null);
  if (!login) throw new AdminAccountError('No Firebase login exists for this email', 404);
  if (login.disabled) {
    throw new AdminAccountError(
      'This login is disabled in Firebase Authentication. Enable it there, then send the link.',
      409
    );
  }

  const link = brandedAdminResetLink(await linker.generatePasswordResetLink(account.email));
  const name = account.displayName || 'there';
  const text = [
    `Assalamu Alaikum ${name},`,
    'Here is a link to set a new password for your Bustandeen admin account:',
    link,
    notes.expired,
    notes.ignore,
    'Istiak',
  ].join('\n\n');
  const html = [
    `<p>Assalamu Alaikum ${escapeHtml(name)},</p>`,
    '<p>Here is a link to set a new password for your Bustandeen admin account:</p>',
    `<p><a href="${escapeHtml(link)}">Set a new password</a></p>`,
    `<p>${escapeHtml(notes.expired)}</p>`,
    `<p>${escapeHtml(notes.ignore)}</p>`,
    '<p>Istiak</p>',
  ].join('');
  const messageId = await sendMail({
    to: account.email,
    subject: 'Set a new password for the Bustandeen admin panel',
    text,
    html,
    from: 'istiak',
  });
  if (!messageId) {
    throw new AdminAccountError(
      'Send failed — check System & ops health for the logged error.',
      502
    );
  }
}

export interface AdminTag {
  role: AdminRole;
  active: boolean;
}

/**
 * Every AdminAccount uid (active or not) with its role. Staff accounts that
 * once signed into the main app also have a User document; the admin user
 * directory badges them and the user counts leave them out.
 */
export const getAdminTagsByUid = async (): Promise<Map<string, AdminTag>> => {
  const rows = await AdminAccount.find().select('firebaseUid role active').lean();
  return new Map(rows.map((r) => [r.firebaseUid, { role: r.role, active: r.active }]));
};

/**
 * Whether this Firebase uid is an active admin's login. Staff who also use the
 * app share that uid with their User document, so deleting or disabling that
 * User would delete or block the admin's own panel login too.
 */
export const isActiveAdminUid = async (uid: string): Promise<boolean> =>
  !!(await AdminAccount.exists({ firebaseUid: uid, active: true }));

/** User filter fragment that leaves out every AdminAccount uid. */
export const excludeAdminUids = async (): Promise<{ uid: { $nin: string[] } }> => ({
  uid: { $nin: [...(await getAdminTagsByUid()).keys()] },
});
