import { createHash, randomBytes } from 'node:crypto';
import admin from 'firebase-admin';
import { isFirebaseInitialized } from '../config/firebaseAdmin.js';
import AdminAccount, { type AnsarDomain, type IAdminAccount } from '../models/AdminAccount.js';
import AdminInvite, { type IAdminInvite } from '../models/AdminInvite.js';
import {
  AdminAccountError,
  linkFirebaseUser,
  type FirebaseAuthLike,
  type FirebaseLink,
} from './adminAccount.service.js';
import { adminUrl, mailAdmin } from './adminNotify.service.js';

const INVITE_HOURS = 48;

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');
const inviteId = (email: string): string => sha256(`invite:${email}`);
const defaultAuth = (): FirebaseAuthLike | null => (isFirebaseInitialized() ? admin.auth() : null);

const gone = () =>
  new AdminAccountError(
    'This invitation has expired, was cancelled or was already used. Ask Istiak for a new one.',
    410
  );

/** What the Servant sees of an invitation: never the token or its hash. */
const forServant = (i: IAdminInvite) => ({
  id: i._id,
  email: i.email,
  displayName: i.displayName,
  ansarDomain: i.ansarDomain,
  createdBy: i.createdBy,
  createdAt: i.createdAt,
  expiresAt: i.expiresAt,
  expired: i.expiresAt.getTime() <= Date.now(),
});

export const listInvites = async () =>
  (await AdminInvite.find().sort({ createdAt: -1 }).lean()).map(forServant);

/**
 * Emails a link that works for 48 hours. Inviting an address again makes a new
 * link and ends the old one. `link` is returned only when the email did not go
 * out, for the Servant to pass on themself.
 */
export const inviteAnsar = async (input: {
  email: string;
  displayName?: string;
  ansarDomain: AnsarDomain;
  createdBy: string;
}): Promise<{ invite: ReturnType<typeof forServant>; link: string | null }> => {
  const { email, ansarDomain } = input;
  if (await AdminAccount.exists({ email: { $eq: email } })) {
    throw new AdminAccountError('An admin account with this email already exists', 409);
  }
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const id = inviteId(email);
  const invite = (await AdminInvite.findById(id)) ?? new AdminInvite({ _id: id });
  invite.email = email;
  invite.displayName = input.displayName || null;
  invite.ansarDomain = ansarDomain;
  invite.tokenHash = sha256(token);
  invite.createdBy = input.createdBy;
  invite.createdAt = now;
  invite.expiresAt = new Date(now.getTime() + INVITE_HOURS * 3_600_000);
  await invite.save();

  // After the #: browsers never send that part, so it is in no server log.
  const page = `/admin/invite#${token}`;
  const sent = await mailAdmin({
    to: email,
    subject: 'You are invited to help run Bustandeen',
    lines: [
      `Assalamu Alaikum${invite.displayName ? ` ${invite.displayName}` : ''},`,
      ansarDomain === 'sadaqah'
        ? 'Istiak invites you to be an Ansar of Bustandeen and look after the donations.'
        : 'Istiak invites you to be an Ansar of Bustandeen and look after zikr requests, feedback and announcements.',
      `The link below works once, for ${INVITE_HOURS} hours. Do not forward it: whoever opens it gets the account.`,
      'If you did not expect this, ignore it and nothing happens.',
    ],
    page,
    linkText: 'Accept the invitation',
  });
  return { invite: forServant(invite), link: sent ? null : adminUrl(page) };
};

export const cancelInvite = async (id: string): Promise<IAdminInvite> => {
  const invite = await AdminInvite.findOneAndDelete({ _id: { $eq: id } });
  if (!invite) throw new AdminAccountError('This invitation is already gone', 404);
  return invite;
};

const live = (token: string) => ({
  tokenHash: { $eq: sha256(token) },
  expiresAt: { $gt: new Date() },
});

/** What the invitation page shows. `hasLogin`: this address already has a
 *  verified Bustandeen account, whose own password opens the panel too. */
export const openInvite = async (token: string, auth = defaultAuth()) => {
  const invite = await AdminInvite.findOne(live(token)).lean();
  if (!invite) throw gone();
  const login = await auth?.getUserByEmail(invite.email).catch(() => null);
  return {
    email: invite.email,
    displayName: invite.displayName,
    ansarDomain: invite.ansarDomain,
    hasLogin: login?.emailVerified ?? false,
  };
};

/**
 * Makes the invited person an Ansar. The invitation is taken first, so two
 * tries at once make one account, and put back when something fails, so the
 * same link can be tried again.
 */
export const acceptInvite = async (
  token: string,
  input: { displayName: string; password?: string },
  auth = defaultAuth()
): Promise<{ account: IAdminAccount; link: FirebaseLink }> => {
  if (!auth) throw new AdminAccountError('Invitations are not configured here', 503);
  const invite = await AdminInvite.findOneAndDelete(live(token)).lean();
  if (!invite) throw gone();
  const { email, ansarDomain, createdBy } = invite;
  const { displayName, password } = input;
  try {
    const { uid, link } = await linkFirebaseUser(auth, { email, password, displayName });
    const account = await AdminAccount.create({
      firebaseUid: uid,
      email,
      displayName,
      role: 'ansar',
      ansarDomain,
      active: true,
      createdBy,
      sessionsValidAfter: new Date(),
    });
    return { account, link };
  } catch (err) {
    await AdminInvite.create(invite).catch((e: unknown) =>
      console.error('Could not put an admin invitation back:', e)
    );
    throw err;
  }
};
