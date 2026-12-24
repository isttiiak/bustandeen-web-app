import AdminAuditLog from '../models/AdminAuditLog.js';
import Donation from '../models/Donation.js';
import FeedbackMessage from '../models/FeedbackMessage.js';
import UpdateEmailCampaign from '../models/UpdateEmailCampaign.js';
import User from '../models/User.js';
import ZikrRequest from '../models/ZikrRequest.js';
import { httpError } from '../utils/httpError.js';

/** One thing that happened between a person and the team, as facts: the page
 *  puts them into words. */
export interface TimelineEvent {
  kind: 'joined' | 'lastActive' | 'email' | 'feedback' | 'zikr' | 'donation' | 'admin';
  at: Date;
  /** Opens the donation, request or message. */
  id?: string;
  /** For an email: welcome, reengagement, custom or update. */
  email?: 'welcome' | 'reengagement' | 'custom' | 'update';
  /** An audit log action. */
  action?: string;
  /** Who did it. Null: the system, or before the audit log had it. */
  by?: string | null;
  /** The name of a request, the kind of a message, the subject of an update. */
  title?: string;
  amount?: number;
  status?: string;
}

/** The newest of each kind. */
const EACH = 50;

const EMAILS = new Map<string, TimelineEvent['email']>([
  ['user.resendWelcome', 'welcome'],
  ['user.reengagementEmail', 'reengagement'],
  ['user.customEmail', 'custom'],
]);

/**
 * Everything between one person and the team, newest first (admin audit N5).
 * NEVER their worship or cycle data: no such model is read here, and
 * adminTimeline.e2e.test.js keeps it so. Donations are only those the person
 * chose to keep in their account, without "Don't record my name".
 */
export const getUserTimeline = async (uid: string): Promise<TimelineEvent[]> => {
  const mine = { userId: { $eq: uid } };
  const user = await User.findOne({ uid: { $eq: uid } })
    .select('createdAt lastActiveAt welcomeEmailSentAt')
    .lean();
  if (!user) throw httpError(404, 'User not found');

  const [log, updates, feedback, requests, donations] = await Promise.all([
    // Who opened this page is in the audit log; here it would bury the rest.
    AdminAuditLog.find({ targetType: 'User', targetId: { $eq: uid }, action: { $ne: 'user.view' } })
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select('action actorEmail createdAt')
      .lean(),
    UpdateEmailCampaign.find({ recipients: { $elemMatch: { uid: { $eq: uid }, status: 'sent' } } })
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select({
        subject: 1,
        createdBy: 1,
        createdAt: 1,
        recipients: { $elemMatch: { uid: { $eq: uid } } },
      })
      .lean(),
    FeedbackMessage.find(mine)
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select('kind category status createdAt')
      .lean(),
    ZikrRequest.find(mine)
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select('name status createdAt')
      .lean(),
    // Who asked not to be named is not named here either.
    Donation.find({ ...mine, isAnonymous: { $ne: true } })
      .sort({ createdAt: -1 })
      .limit(EACH)
      .select('amount status createdAt')
      .lean(),
  ]);

  const events: TimelineEvent[] = [
    ...log.map(({ action, actorEmail, createdAt }): TimelineEvent => {
      const email = EMAILS.get(action);
      return { kind: email ? 'email' : 'admin', at: createdAt, action, email, by: actorEmail };
    }),
    ...updates.map((c): TimelineEvent => ({
      kind: 'email',
      email: 'update',
      at: c.recipients[0]?.sentAt ?? c.createdAt,
      title: c.subject,
      by: c.createdBy,
    })),
    ...feedback.map((f): TimelineEvent => ({
      kind: 'feedback',
      id: String(f._id),
      at: f.createdAt,
      title: [f.kind, ...f.category].join(', '),
      status: f.status,
    })),
    ...requests.map((z): TimelineEvent => ({
      kind: 'zikr',
      id: String(z._id),
      at: z.createdAt,
      title: z.name,
      status: z.status,
    })),
    ...donations.map((d): TimelineEvent => ({
      kind: 'donation',
      id: String(d._id),
      at: d.createdAt,
      amount: d.amount,
      status: d.status,
    })),
  ];
  // The batch for older accounts is one audit entry for everyone, and the
  // first welcome emails went out by themselves: only the stamp knows them.
  if (user.welcomeEmailSentAt && !events.some((e) => e.email === 'welcome'))
    events.push({ kind: 'email', email: 'welcome', at: user.welcomeEmailSentAt, by: null });
  if (user.lastActiveAt) events.push({ kind: 'lastActive', at: user.lastActiveAt });
  // Some old accounts have no join date.
  if (user.createdAt) events.push({ kind: 'joined', at: user.createdAt });
  return events.sort((a, b) => b.at.getTime() - a.at.getTime());
};
