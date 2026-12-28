import User, { type AccountCloser } from '../models/User.js';
import DeletionCount from '../models/DeletionCount.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { httpError } from '../utils/httpError.js';
import { excludeAdminUids, isActiveAdminUid } from './adminAccount.service.js';
import type { CronResult } from './cron.service.js';
import { deleteLogin, purgeAccountData, tagFeedbackOf } from './user.service.js';

/**
 * Deleting an account, now or after a wait.
 *
 * With a wait the account closes at once: nobody can use it, friends no longer see it and
 * no update emails go to it (`User.deleteAfter` is set). Its data stays until that moment,
 * then the daily job deletes it. A person who closed their own account can bring it back
 * until then; one an admin closed can only be kept by an admin.
 */

/** The wait on the website (owner, 2026-12-28). /privacy and /delete-account name it. */
export const USER_WAIT_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Matches the accounts that are open; also those from before the field existed. */
export const NOT_CLOSED = { deleteAfter: null };

const countDeletion = async (by: AccountCloser): Promise<void> => {
  try {
    await DeletionCount.updateOne(
      { _id: bangladeshDay(new Date()).slice(0, 7) },
      { $inc: by === 'user' ? { byUser: 1 } : { byAdmin: 1 } },
      { upsert: true }
    );
  } catch (err) {
    // The account is gone either way; a missing number must not say otherwise.
    console.error('Failed to count a deleted account:', err);
  }
};

/**
 * Deletes the account for good, now: its data, then its sign-in. When the sign-in could
 * not be removed the person still has it, and finishes by deleting once more.
 */
export async function deleteAccount(uid: string, by: AccountCloser): Promise<void> {
  await purgeAccountData(uid, by);
  await deleteLogin(uid);
  await countDeletion(by);
}

/** Closes an account and sets the day it is deleted. */
export async function closeAccount(uid: string, by: AccountCloser, days: number): Promise<Date> {
  const now = new Date();
  const deleteAfter = new Date(now.getTime() + days * DAY_MS);
  const user = await User.findOneAndUpdate(
    { uid, ...NOT_CLOSED },
    { $set: { deleteAfter, closedAt: now, closedBy: by } }
  ).select('uid email');
  if (!user) {
    if (await User.exists({ uid })) throw httpError(409, 'This account is already closed.');
    throw httpError(404, 'User not found');
  }
  await tagFeedbackOf(uid, user.email, by);
  return deleteAfter;
}

/** Opens a closed account again. Only before its day, so it never meets the daily job. */
export async function reopenAccount(uid: string, closedBy: AccountCloser): Promise<void> {
  const user = await User.findOneAndUpdate(
    { uid, closedBy, deleteAfter: { $gt: new Date() } },
    { $set: { deleteAfter: null, closedAt: null, closedBy: null } }
  ).select('uid email');
  if (!user) throw httpError(409, 'This account can no longer be brought back.');
  await tagFeedbackOf(uid, user.email, null);
}

/** Of these accounts, the ones that are closed: friends must not see them. */
export async function closedAmong(uids: string[]): Promise<Set<string>> {
  if (!uids.length) return new Set();
  const rows = await User.find({ uid: { $in: uids }, deleteAfter: { $ne: null } })
    .select('uid')
    .lean();
  return new Set(rows.map((r) => r.uid));
}

/** Stops before the function's own limit (300 s, api/send.ts); the rest go the next day. */
const JOB_BUDGET_MS = 240_000;

/**
 * The daily job: deletes every closed account whose day has come. The sign-in goes first
 * here. Nobody is there to try again, so a failure must leave the User row, by which the
 * next run finds the account and finishes.
 */
export async function deleteDueAccounts(): Promise<CronResult> {
  const started = Date.now();
  const due = await User.find({ deleteAfter: { $ne: null, $lte: new Date() } })
    .sort({ deleteAfter: 1 })
    .select('uid closedBy')
    .lean();
  let deleted = 0;
  let failed = 0;
  let staff = 0;
  for (const { uid, closedBy } of due) {
    if (Date.now() - started > JOB_BUDGET_MS) break;
    try {
      // Made an admin during the wait: deleting the sign-in would lock them out of the panel.
      if (await isActiveAdminUid(uid)) {
        staff++;
        continue;
      }
      const by = closedBy ?? 'user';
      await deleteLogin(uid);
      await purgeAccountData(uid, by);
      await countDeletion(by);
      deleted++;
    } catch (err) {
      failed++;
      console.error('Failed to delete a closed account:', err);
    }
  }
  const left = due.length - deleted - failed - staff;
  const detail = [
    `${deleted} accounts deleted`,
    ...(failed ? [`${failed} failed, tried again tomorrow`] : []),
    ...(staff ? [`${staff} kept: active admin logins`] : []),
    ...(left ? [`${left} left for tomorrow`] : []),
  ].join(', ');
  return { ok: failed === 0 && staff === 0, detail };
}

export interface DeletionNumbers {
  /** Newest month first; a month with none is not listed. */
  months: { month: string; byUser: number; byAdmin: number }[];
  total: { byUser: number; byAdmin: number };
  /** Closed now, not deleted yet. */
  waiting: { byUser: number; byAdmin: number };
}

export async function getDeletionNumbers(): Promise<DeletionNumbers> {
  const notStaff = await excludeAdminUids();
  const waitingFor = (closedBy: AccountCloser) =>
    User.countDocuments({ ...notStaff, closedBy, deleteAfter: { $ne: null } });
  const [rows, byUser, byAdmin] = await Promise.all([
    DeletionCount.find().sort({ _id: -1 }).lean(),
    waitingFor('user'),
    waitingFor('admin'),
  ]);
  return {
    months: rows.slice(0, 12).map((r) => ({
      month: r._id,
      byUser: r.byUser ?? 0,
      byAdmin: r.byAdmin ?? 0,
    })),
    total: {
      byUser: rows.reduce((n, r) => n + (r.byUser ?? 0), 0),
      byAdmin: rows.reduce((n, r) => n + (r.byAdmin ?? 0), 0),
    },
    waiting: { byUser, byAdmin },
  };
}
