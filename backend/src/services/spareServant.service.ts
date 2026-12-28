import { randomInt } from 'node:crypto';
import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';
import { logAdminAction } from './adminAudit.service.js';
import {
  AdminAccountError,
  linkFirebaseUser,
  type FirebaseAuthLike,
} from './adminAccount.service.js';

/** Without 0/O and 1/I/L: it is written down and typed from paper. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const GROUPS = 6;
const GROUP_LENGTH = 4;

/** 24 characters, about 118 bits: "K7QF-…". */
const paperPassword = (): string =>
  Array.from({ length: GROUPS }, () =>
    Array.from({ length: GROUP_LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('')
  ).join('-');

/** Why a spare Servant cannot be made for this address, or null. */
export const spareServantProblem = async (
  auth: Pick<FirebaseAuthLike, 'getUserByEmail'>,
  email: string
): Promise<string | null> => {
  const spare = await AdminAccount.findOne({ spare: true, active: true }).lean();
  if (spare) return `There is a spare Servant already: ${spare.email}. Deactivate it first.`;
  if (await AdminAccount.exists({ email })) return 'This address is an admin already.';
  try {
    await auth.getUserByEmail(email);
    return 'This address has a Bustandeen login already. Use one that has none, so that its only password is the sealed one.';
  } catch (err) {
    if ((err as { code?: string }).code === 'auth/user-not-found') return null;
    throw err;
  }
};

/**
 * NL7: a second Servant for the day the first cannot sign in. Made only from
 * the command line, by whoever holds the server's keys: the panel can add an
 * Ansar and never a Servant. The password is returned once and stored nowhere.
 */
export const createSpareServant = async (
  auth: FirebaseAuthLike,
  email: string
): Promise<{ account: IAdminAccount; password: string }> => {
  const problem = await spareServantProblem(auth, email);
  if (problem) throw new AdminAccountError(problem, 409);
  const password = paperPassword();
  const { uid } = await linkFirebaseUser(auth, { email, password, displayName: 'Spare Servant' });
  const account = await AdminAccount.create({
    firebaseUid: uid,
    email,
    displayName: 'Spare Servant',
    role: 'servant',
    ansarDomain: null,
    active: true,
    spare: true,
    createdBy: 'spare-servant script',
    sessionsValidAfter: new Date(),
    emailChoices: { digest: false, newDonation: false, opsAlerts: false },
  });
  await logAdminAction({
    actorEmail: 'command line',
    actorRole: 'servant',
    action: 'account.spareCreated',
    targetType: 'AdminAccount',
    targetId: String(account._id),
    metadata: { email },
  });
  return { account, password };
};
