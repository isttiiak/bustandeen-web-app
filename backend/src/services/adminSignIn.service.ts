import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';
import { logAdminAction } from './adminAudit.service.js';
import { mailAdmin, servantEmails } from './adminNotify.service.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { deviceName } from '../utils/deviceName.js';

/** Sign-ins leave the audit log after this long (owner decision D5). */
const SIGN_IN_KEPT_DAYS = 90;
const SIGN_IN_KEPT_MS = SIGN_IN_KEPT_DAYS * 24 * 60 * 60 * 1000;

/** How many password entries an account remembers as already recorded. A
 *  session lasts 12 hours, so this only has to cover those. */
const REMEMBERED_SIGN_INS = 50;

interface SignIn {
  /** The token's auth_time in seconds: when the password was entered. */
  authTime: number | undefined;
  userAgent: string | undefined;
  /** Two-step sign-in is on and the code has not been entered yet. */
  codeNeeded: boolean;
}

/** One use of the spare Servant is one session, however often it is asked for
 *  its password. */
const SESSION_MS = 12 * 60 * 60 * 1000;

/** NL7: everyone hears when the sealed account is opened, itself included, so
 *  it can never be used quietly. */
const tellSpareUsed = async (
  account: IAdminAccount,
  { browser, system }: { browser: string; system: string }
): Promise<void> => {
  const admins = await AdminAccount.find({ active: true }).select('email').lean();
  await Promise.all(
    admins.map(({ email }) =>
      mailAdmin({
        to: email,
        subject: 'The spare Servant account was just used',
        lines: [
          `Someone signed in to the admin panel as ${account.email}, with ${browser} on ${system}.`,
          'This account is kept sealed for the day the Servant cannot sign in.',
          'If nobody told you about this, call Istiak now. The Servant can deactivate the account under Manage Ansars.',
        ],
        page: '/admin/accounts',
      })
    )
  );
};

/** N7: a browser and system this account has not signed in with for as long
 *  as sign-ins are kept. The admin and every Servant hear of it. */
const tellNewDevice = async (
  account: IAdminAccount,
  { browser, system }: { browser: string; system: string },
  codeNeeded: boolean
): Promise<void> => {
  const code = codeNeeded ? ['The two-step code was not entered yet at that moment.'] : [];
  const others = (await servantEmails()).filter((email) => email !== account.email);
  await Promise.all([
    mailAdmin({
      to: account.email,
      subject: 'New sign-in to your Bustandeen admin account',
      lines: [
        `Your admin account was just signed in to with ${browser} on ${system}, which it has not used in the last ${SIGN_IN_KEPT_DAYS} days.`,
        ...code,
        'If this was you, there is nothing to do. If not, change your password in the panel now and tell Istiak.',
      ],
      page: '/admin',
    }),
    ...others.map((to) =>
      mailAdmin({
        to,
        subject: 'An admin signed in with a new browser',
        lines: [
          `${account.email} just signed in with ${browser} on ${system}, which this account has not used in the last ${SIGN_IN_KEPT_DAYS} days.`,
          ...code,
          'If this was not expected, ask them, or open Manage Ansars and deactivate the account.',
        ],
        page: '/admin/accounts',
      })
    ),
  ]);
};

/**
 * Records each password entry once: a sign-in, or the password typed again
 * for a protected action (Firebase does not tell the two apart). It runs on
 * every admin request, not on the page that reports a sign-in, so a session
 * used outside the panel is recorded too; one already recorded costs no
 * query. Never throws: a missing record must not lock an admin out.
 */
export const recordSignIn = async (account: IAdminAccount, signIn: SignIn): Promise<void> => {
  if (signIn.authTime === undefined) return;
  const at = new Date(signIn.authTime * 1000);
  if (account.recentSignIns?.some((d) => d.getTime() === at.getTime())) return;
  try {
    // The panel opens with several requests at once: only one of them records.
    const claimed = await AdminAccount.updateOne(
      { _id: account._id, recentSignIns: { $ne: at } },
      { $push: { recentSignIns: { $each: [at], $slice: -REMEMBERED_SIGN_INS } } }
    );
    if (claimed.modifiedCount === 0) return;
    const device = deviceName(signIn.userAgent);
    const known = await AdminAuditLog.exists({
      actorEmail: account.email,
      action: 'account.signIn',
      'metadata.browser': device.browser,
      'metadata.system': device.system,
    });
    await logAdminAction({
      actorEmail: account.email,
      actorUid: account.firebaseUid,
      actorRole: account.role,
      action: 'account.signIn',
      targetType: 'AdminAccount',
      targetId: String(account._id),
      metadata: {
        ...device,
        ...(signIn.codeNeeded ? { twoStep: 'code not entered yet' } : {}),
      },
      createdAt: at,
      expiresAt: new Date(at.getTime() + SIGN_IN_KEPT_MS),
    });
    if (account.spare) {
      const inUse = account.recentSignIns?.some(
        (d) => Math.abs(at.getTime() - d.getTime()) < SESSION_MS
      );
      if (!inUse) await tellSpareUsed(account, device);
    } else if (!known) await tellNewDevice(account, device, signIn.codeNeeded);
  } catch (err) {
    console.error('Failed to record an admin sign-in:', err);
  }
};

/** The Servants, and the admin: whoever did this may not be them. */
const tellRelinked = async (account: IAdminAccount, device: string): Promise<void> => {
  const to = new Set([account.email, ...(await servantEmails())]);
  await Promise.all(
    [...to].map((email) =>
      mailAdmin({
        to: email,
        subject: 'An admin account was connected to a new login',
        lines: [
          `The admin account ${account.email} was just connected to a new Firebase login, from ${device}.`,
          'This happens when its login was deleted and made again with the same email. Its older sign-ins no longer work.',
          'If this was not expected, tell Istiak. The Servant can deactivate the account under Manage Ansars.',
        ],
        page: '/admin/accounts',
      })
    )
  );
};

/**
 * Someone deleted and recreated an admin's Firebase account: same email, new
 * uid. Points the active row at the new uid instead of locking the admin out.
 * Only call it with an email Firebase says is verified. It is recorded, ends
 * every sign-in before this one, and tells them and the Servant. Null when no active
 * admin has this email.
 */
export const relinkAdmin = async (
  email: string,
  uid: string,
  authTime: number | undefined,
  userAgent: string | undefined
): Promise<IAdminAccount | null> => {
  const account = await AdminAccount.findOneAndUpdate(
    { email, active: true, firebaseUid: { $ne: uid } },
    {
      $set: {
        firebaseUid: uid,
        sessionsValidAfter: authTime === undefined ? new Date() : new Date(authTime * 1000),
      },
    },
    { returnDocument: 'after' }
  );
  // Another request of the same page load was first: it recorded and emailed.
  if (!account) return AdminAccount.findOne({ firebaseUid: uid, active: true });

  const { browser, system } = deviceName(userAgent);
  await logAdminAction({
    actorEmail: account.email,
    actorUid: uid,
    actorRole: account.role,
    action: 'account.relinked',
    targetType: 'AdminAccount',
    targetId: String(account._id),
    metadata: { browser, system },
  });
  try {
    await tellRelinked(account, `${browser} on ${system}`);
  } catch (err) {
    console.error('Failed to email about a re-linked admin:', err);
  }
  return account;
};
