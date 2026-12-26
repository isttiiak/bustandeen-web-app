import AdminAccount from '../models/AdminAccount.js';
import CronRun from '../models/CronRun.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { countOf, oncePer, type Outcome } from './adminMailOnce.js';
import { mailAdmin } from './adminNotify.service.js';
import { getQueue, type AdminQueue } from './adminStats.service.js';
import type { CronResult } from './cron.service.js';
import { sendMoonReminder } from './moonReminder.service.js';
import { findOpsProblems } from './opsAlert.service.js';

const DAY_MS = 24 * 3_600_000;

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
  lines.push('You can turn this email off under My account in the panel.');
  return {
    subject: waiting.length ? `Waiting for you: ${waiting.join(', ')}` : 'Moon sighting is due',
    lines,
  };
};

/** `moonTold`: the moon reminder went out on its own, so it is not repeated. */
const sendDigests = async (now: Date, day: string, moonTold: boolean): Promise<Outcome[]> => {
  const admins = await AdminAccount.find({
    active: true,
    'emailChoices.digest': { $ne: false },
  });
  const outcomes = await Promise.all(
    admins.map(async (admin): Promise<Outcome | null> => {
      const { moon, ...queue } = await getQueue(admin.role, admin.ansarDomain, now);
      const digest = digestLines(moonTold || !moon ? queue : { ...queue, moon }, now);
      if (!digest) return null;
      return oncePer(admin, 'digestDay', day, () =>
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
      oncePer(servant, 'opsAlertDay', day, () =>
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

/** The daily emails to the team, 08:00 in Bangladesh: what waits (N2, with the
 *  moon reminder N14, on its own when a fast or an Eid waits for it) and what
 *  is broken (N13). Nothing to say, nothing sent. */
export const runAdminMorning = async (now = new Date()): Promise<CronResult> => {
  const day = bangladeshDay(now);
  // Alerts first: they read the emails that failed before this run.
  const alerts = await sendOpsAlerts(now, day);
  const moon = await sendMoonReminder('morning', now);
  const digests = await sendDigests(now, day, moon !== null);
  const failed = countOf([...alerts, ...(moon ?? []), ...digests], 'failed');
  return {
    ok: failed === 0,
    detail: `${countOf(digests, 'sent')} digests, ${countOf(alerts, 'sent')} alerts and ${countOf(moon ?? [], 'sent')} moon reminders sent, ${failed} failed`,
  };
};
