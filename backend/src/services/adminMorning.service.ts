import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';
import CronRun from '../models/CronRun.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { mailAdmin } from './adminNotify.service.js';
import { getQueue, type AdminQueue } from './adminStats.service.js';
import type { CronResult } from './cron.service.js';
import { findOpsProblems } from './opsAlert.service.js';

const DAY_MS = 24 * 3_600_000;

type DayField = 'digestDay' | 'opsAlertDay';
type Outcome = 'sent' | 'failed' | 'already';

/** One email of a kind per admin per day, also when Vercel calls the job
 *  twice. A send that failed gives the day back, so a second call can retry. */
const oncePerDay = async (
  account: Pick<IAdminAccount, '_id'>,
  field: DayField,
  day: string,
  send: () => Promise<boolean>
): Promise<Outcome> => {
  const claimed = await AdminAccount.updateOne(
    { _id: account._id, [field]: { $ne: day } },
    { $set: { [field]: day } }
  );
  if (claimed.modifiedCount === 0) return 'already';
  if (await send()) return 'sent';
  await AdminAccount.updateOne({ _id: account._id }, { $set: { [field]: null } });
  return 'failed';
};

const AREAS = [
  ['sadaqah', 'donation', 'donations'],
  ['zikr', 'zikr request', 'zikr requests'],
  ['feedback', 'message', 'messages'],
] as const;

/** What the digest says, or null when there is nothing to say. */
const digestLines = (queue: AdminQueue, now: Date): { subject: string; lines: string[] } | null => {
  const waiting = AREAS.flatMap(([kind, one, many]) => {
    const n = queue.counts[kind] ?? 0;
    return n ? [`${n} ${n === 1 ? one : many}`] : [];
  });
  const lines: string[] = [];
  if (waiting.length) {
    lines.push(`Waiting for you: ${waiting.join(', ')}.`);
    const oldest = queue.items[0];
    const days = oldest && Math.floor((now.getTime() - oldest.createdAt.getTime()) / DAY_MS);
    if (days) lines.push(`The oldest has waited ${days} day${days === 1 ? '' : 's'}.`);
  }
  if (queue.moon) {
    lines.push(
      `Moon sighting: ${queue.moon.monthName} ${queue.moon.hijriYear} is next in Bangladesh. Enter the committee's announcement when it is out.`
    );
  }
  if (!lines.length) return null;
  lines.push("You can turn this email off at the bottom of the panel's Home page.");
  return {
    subject: waiting.length ? `Waiting for you: ${waiting.join(', ')}` : 'Moon sighting is due',
    lines,
  };
};

const sendDigests = async (now: Date, day: string): Promise<Outcome[]> => {
  const admins = await AdminAccount.find({
    active: true,
    'emailChoices.digest': { $ne: false },
  });
  const outcomes = await Promise.all(
    admins.map(async (admin): Promise<Outcome | null> => {
      const digest = digestLines(await getQueue(admin.role, admin.ansarDomain, now), now);
      if (!digest) return null;
      return oncePerDay(admin, 'digestDay', day, () =>
        mailAdmin({ to: admin.email, ...digest, page: '/admin' })
      );
    })
  );
  return outcomes.filter((o) => o !== null);
};

const sendOpsAlerts = async (now: Date, day: string): Promise<Outcome[]> => {
  const last = await CronRun.findById('admin-morning').lean();
  const problems = await findOpsProblems(now, last?.ranAt ?? new Date(now.getTime() - DAY_MS));
  if (!problems.length) return [];
  const servants = await AdminAccount.find({
    active: true,
    role: 'servant',
    'emailChoices.opsAlerts': { $ne: false },
  });
  return Promise.all(
    servants.map((servant) =>
      oncePerDay(servant, 'opsAlertDay', day, () =>
        mailAdmin({
          to: servant.email,
          subject: `Bustandeen needs a look: ${problems.length} problem${problems.length === 1 ? '' : 's'}`,
          lines: problems,
          page: '/admin/ops-health',
        })
      )
    )
  );
};

const count = (outcomes: Outcome[], outcome: Outcome) =>
  outcomes.filter((o) => o === outcome).length;

/** The daily emails to the team, 08:00 in Bangladesh: what waits (N2, with the
 *  moon reminder N14) and what is broken (N13). Nothing to say, nothing sent. */
export const runAdminMorning = async (now = new Date()): Promise<CronResult> => {
  const day = bangladeshDay(now);
  // Alerts first: they read the emails that failed before this run.
  const alerts = await sendOpsAlerts(now, day);
  const digests = await sendDigests(now, day);
  const failed = count([...alerts, ...digests], 'failed');
  return {
    ok: failed === 0,
    detail: `${count(digests, 'sent')} digests and ${count(alerts, 'sent')} alerts sent, ${failed} failed`,
  };
};
