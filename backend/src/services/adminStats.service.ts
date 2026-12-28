import Donation from '../models/Donation.js';
import DonationStats from '../models/DonationStats.js';
import ZikrRequest from '../models/ZikrRequest.js';
import FeedbackMessage from '../models/FeedbackMessage.js';
import User from '../models/User.js';
import AdminAuditLog from '../models/AdminAuditLog.js';
import { countOpenFeedback } from './feedback.service.js';
import { awaitedMonth, type AwaitedMonth } from './moonSighting.service.js';
import { getDeletionNumbers, NOT_CLOSED, type DeletionNumbers } from './accountDeletion.service.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { excludeAdminUids } from './adminAccount.service.js';
import type { AdminRole, AnsarDomain } from '../models/AdminAccount.js';

export interface AdminOverviewStats {
  // Home reads the counts from getQueue since v5.213.0. They stay for a tab
  // still open on the version before, which would show 0 without them.
  pendingSadaqah?: number;
  pendingZikrRequests?: number;
  openFeedback?: number;
  servant?: {
    totalVerifiedAmount: number;
    newUsersThisWeek: number;
    totalUsers: number;
    recentAuditLog: { actorEmail: string; action: string; createdAt: Date }[];
    activity: UserActivity;
    deletions: DeletionNumbers;
  };
}

/**
 * How many people use the app, from User.lastActiveAt (stamped on every app
 * open by /api/auth/verify, and on zikr logs). Staff, disabled and closed accounts are
 * left out. "Came back" looks at people who signed up 8 to 35 days ago and
 * counts those seen again at least 7 days after signing up.
 */
interface UserActivity {
  today: number;
  week: number;
  month: number;
  /** Sign-ups per rolling 7-day window, newest first: [0] is the last 7 days. */
  signupsByWeek: number[];
  cameBack: { cohort: number; returned: number };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SIGNUP_WEEKS = 8;

const getUserActivity = async (now = new Date()): Promise<UserActivity> => {
  const base = { ...(await excludeAdminUids()), disabled: { $ne: true }, ...NOT_CLOSED };
  const ago = (days: number) => new Date(now.getTime() - days * DAY_MS);
  const activeSince = (days: number) =>
    User.countDocuments({ ...base, lastActiveAt: { $gte: ago(days) } });

  const [today, week, month, signupsByWeek, cohort, returned] = await Promise.all([
    activeSince(1),
    activeSince(7),
    activeSince(30),
    Promise.all(
      Array.from({ length: SIGNUP_WEEKS }, (_, i) =>
        User.countDocuments({ ...base, createdAt: { $gte: ago(7 * (i + 1)), $lt: ago(7 * i) } })
      )
    ),
    User.countDocuments({ ...base, createdAt: { $gte: ago(35), $lt: ago(8) } }),
    User.countDocuments({
      ...base,
      createdAt: { $gte: ago(35), $lt: ago(8) },
      $expr: { $gte: ['$lastActiveAt', { $add: ['$createdAt', 7 * DAY_MS] }] },
    }),
  ]);
  return { today, week, month, signupsByWeek, cameBack: { cohort, returned } };
};

type QueueKind = 'sadaqah' | 'zikr' | 'feedback';

/** One thing waiting for an admin. No name or email of the person: the page
 *  it opens shows those. */
interface QueueItem {
  id: string;
  kind: QueueKind;
  title: string;
  detail: string;
  createdAt: Date;
}

export interface AdminQueue {
  /** Everything waiting, per area. An area this admin cannot open is absent. */
  counts: Partial<Record<QueueKind, number>>;
  /** The oldest of each area, all together oldest first. */
  items: QueueItem[];
  /** The month whose start is to be entered now (N14), for those who can. */
  moon?: AwaitedMonth;
}

const QUEUE_OLDEST = 10;
const EXCERPT = 120;

const pendingDonations = async (): Promise<QueueItem[]> => {
  const rows = await Donation.find({ status: 'pending' })
    .sort({ createdAt: 1 })
    .limit(QUEUE_OLDEST)
    .select('amount createdAt')
    .lean();
  return rows.map((d) => ({
    id: String(d._id),
    kind: 'sadaqah',
    title: `Donation of ৳${d.amount.toLocaleString('en-US')}`,
    detail: 'Check the bKash transaction',
    createdAt: d.createdAt,
  }));
};

const pendingZikr = async (): Promise<QueueItem[]> => {
  const rows = await ZikrRequest.find({ status: 'pending' })
    .sort({ createdAt: 1 })
    .limit(QUEUE_OLDEST)
    .select('name possibleDuplicateOf createdAt')
    .lean();
  return rows.map((z) => ({
    id: String(z._id),
    kind: 'zikr',
    title: `Zikr request: ${z.name}`,
    detail: z.possibleDuplicateOf ? 'Looks like one that already exists' : 'Approve or reject',
    createdAt: z.createdAt,
  }));
};

const openFeedback = async (): Promise<QueueItem[]> => {
  const rows = await FeedbackMessage.find({ status: 'open' })
    .sort({ createdAt: 1 })
    .limit(QUEUE_OLDEST)
    .select('kind category message createdAt')
    .lean();
  return rows.map((f) => ({
    id: String(f._id),
    kind: 'feedback',
    title:
      f.kind === 'contact' ? 'Contact message' : ['Feedback', ...f.category.slice(0, 1)].join(': '),
    detail: f.message.replace(/\s+/g, ' ').trim().slice(0, EXCERPT),
    createdAt: f.createdAt,
  }));
};

/** What waits for this admin, for the menu's counts and the list on Home.
 *  Kept apart from getOverview: every page asks for it, so it stays cheap. */
export const getQueue = async (
  role: AdminRole,
  ansarDomain: AnsarDomain | null,
  now = new Date()
): Promise<AdminQueue> => {
  const isServant = role === 'servant';
  const counts: AdminQueue['counts'] = {};
  const lists: Promise<QueueItem[]>[] = [];
  const counting: Promise<void>[] = [];
  const area = (kind: QueueKind, count: Promise<number>, list: Promise<QueueItem[]>) => {
    counting.push(count.then((n) => void Object.assign(counts, { [kind]: n })));
    lists.push(list);
  };
  if (isServant || ansarDomain === 'sadaqah') {
    area('sadaqah', Donation.countDocuments({ status: 'pending' }).exec(), pendingDonations());
  }
  if (isServant || ansarDomain === 'general') {
    area('zikr', ZikrRequest.countDocuments({ status: 'pending' }).exec(), pendingZikr());
    area('feedback', countOpenFeedback(), openFeedback());
  }
  const [items, moon] = await Promise.all([
    Promise.all(lists),
    isServant || ansarDomain === 'general' ? awaitedMonth(bangladeshDay(now)) : null,
    Promise.all(counting),
  ]);
  return {
    counts,
    items: items.flat().sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
    ...(moon ? { moon } : {}),
  };
};

/**
 * Returns a DIFFERENT shape per caller's role/domain — the only gate on this
 * endpoint is requireAdminAuth (any active admin), so the service itself must
 * never compute a cross-domain number for a request that shouldn't see it,
 * rather than relying on the frontend to just not render it.
 */
export const getOverview = async (
  role: AdminRole,
  ansarDomain: AnsarDomain | null
): Promise<AdminOverviewStats> => {
  const isServant = role === 'servant';
  const canSeeSadaqah = isServant || ansarDomain === 'sadaqah';
  const canSeeGeneral = isServant || ansarDomain === 'general';

  const stats: AdminOverviewStats = {};

  const tasks: Promise<void>[] = [];

  if (canSeeSadaqah) {
    tasks.push(
      Donation.countDocuments({ status: 'pending' }).then((n) => {
        stats.pendingSadaqah = n;
      })
    );
  }
  if (canSeeGeneral) {
    tasks.push(
      ZikrRequest.countDocuments({ status: 'pending' }).then((n) => {
        stats.pendingZikrRequests = n;
      })
    );
    tasks.push(
      countOpenFeedback().then((n) => {
        stats.openFeedback = n;
      })
    );
  }
  if (isServant) {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    // Staff accounts (AdminAccount) that also signed into the app are not users.
    const notAdmin = { ...(await excludeAdminUids()), ...NOT_CLOSED };
    tasks.push(
      Promise.all([
        DonationStats.findById('current'),
        User.countDocuments({ ...notAdmin, createdAt: { $gte: weekAgo } }),
        User.countDocuments(notAdmin),
        // Sign-ins have their place in the audit log; here they would hide the work.
        AdminAuditLog.find({ action: { $ne: 'account.signIn' } })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('actorEmail action createdAt'),
        getUserActivity(),
        getDeletionNumbers(),
      ]).then((numbers) => {
        const [donationStats, newUsersThisWeek, totalUsers, recentAuditLog, activity, deletions] =
          numbers;
        stats.servant = {
          totalVerifiedAmount: donationStats?.totalVerifiedAmount ?? 0,
          newUsersThisWeek,
          totalUsers,
          recentAuditLog: recentAuditLog.map((e) => ({
            actorEmail: e.actorEmail,
            action: e.action,
            createdAt: e.createdAt,
          })),
          activity,
          deletions,
        };
      })
    );
  }

  await Promise.all(tasks);
  return stats;
};
