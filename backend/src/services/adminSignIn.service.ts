import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';
import { logAdminAction } from './adminAudit.service.js';
import { sendMail } from './email.service.js';
import { escapeHtml } from './sadaqahEmail.templates.js';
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
    await logAdminAction({
      actorEmail: account.email,
      actorUid: account.firebaseUid,
      actorRole: account.role,
      action: 'account.signIn',
      targetType: 'AdminAccount',
      targetId: String(account._id),
      metadata: {
        ...deviceName(signIn.userAgent),
        ...(signIn.codeNeeded ? { twoStep: 'code not entered yet' } : {}),
      },
      createdAt: at,
      expiresAt: new Date(at.getTime() + SIGN_IN_KEPT_MS),
    });
  } catch (err) {
    console.error('Failed to record an admin sign-in:', err);
  }
};

const tellServants = async (account: IAdminAccount, device: string): Promise<void> => {
  const servants = await AdminAccount.find({ role: 'servant', active: true }).select('email');
  const lines = [
    `The admin account ${account.email} was just connected to a new Firebase login, from ${device}.`,
    'This happens when its login was deleted and made again with the same email. Its older sign-ins no longer work.',
    'If this was not expected, open Manage Ansars and deactivate the account.',
  ];
  await Promise.all(
    servants.map(({ email }) =>
      sendMail({
        to: email,
        subject: 'An admin account was connected to a new login',
        text: lines.join('\n\n'),
        html: lines.map((line) => `<p>${escapeHtml(line)}</p>`).join(''),
        from: 'istiak',
      })
    )
  );
};

/**
 * Someone deleted and recreated an admin's Firebase account: same email, new
 * uid. Points the active row at the new uid instead of locking the admin out.
 * Only call it with an email Firebase says is verified. It is recorded, ends
 * every sign-in before this one, and tells the Servant. Null when no active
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
    await tellServants(account, `${browser} on ${system}`);
  } catch (err) {
    console.error('Failed to email the Servant about a re-linked admin:', err);
  }
  return account;
};
