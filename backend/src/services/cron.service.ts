import CronRun from '../models/CronRun.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { verifySender, type EmailSender } from './email.service.js';

export type CronJob =
  | 'rebuild'
  | 'email-check'
  | 'moon-rebuild'
  | 'admin-morning'
  | 'moon-evening'
  | 'moon-night'
  | 'update-emails'
  | 'quran-texts'
  | 'account-deletions'
  | 'database-backup';

export interface CronResult {
  ok: boolean;
  detail: string;
}

interface JobPlan {
  /** What the panel and the alert email call it. */
  name: string;
  /** Hours after which it is late; null for a job that only runs on demand.
   *  Vercel Hobby starts a daily job anywhere within its hour, hence 26. */
  lateAfterHours: number | null;
}

const DAILY = 26;
/** Every job, so that one which stopped, or never started, is seen (NL2).
 *  The times are in /vercel.json; cron.e2e.test.js checks none is missing. */
export const JOBS: Record<CronJob, JobPlan> = {
  'account-deletions': {
    name: 'Closed accounts to delete (daily, 01:00 BD)',
    lateAfterHours: DAILY,
  },
  'admin-morning': { name: 'Emails to the admins (daily, 08:00 BD)', lateAfterHours: DAILY },
  'database-backup': { name: 'Database backup (daily, 03:00 BD)', lateAfterHours: 48 },
  'email-check': { name: 'Email login check (daily, 07:00 BD)', lateAfterHours: DAILY },
  'moon-evening': { name: 'Moon reminder (daily, 19:00 BD)', lateAfterHours: DAILY },
  'moon-night': { name: 'Second moon reminder (daily, 21:00 BD)', lateAfterHours: DAILY },
  'moon-rebuild': { name: 'Rebuild after a moon record (on demand)', lateAfterHours: null },
  'quran-texts': { name: 'Quran Foundation texts (daily, 02:00 BD)', lateAfterHours: DAILY },
  rebuild: { name: 'Monthly rebuild (1st, 06:30 BD)', lateAfterHours: 32 * 24 },
  'update-emails': { name: 'Unfinished update emails (daily, 10:00 BD)', lateAfterHours: DAILY },
};

/** Saves the outcome of a job run; never throws (a logging failure must not
 *  turn a successful job into a failed response). */
export const recordCronRun = async (job: CronJob, result: CronResult): Promise<void> => {
  const now = new Date();
  try {
    await CronRun.updateOne(
      { _id: job },
      {
        $set: {
          ok: result.ok,
          detail: result.detail.slice(0, 300),
          ranAt: now,
          ...(result.ok ? { lastOkAt: now } : {}),
        },
        ...(result.ok ? {} : { $setOnInsert: { lastOkAt: null } }),
      },
      { upsert: true }
    );
  } catch (err) {
    console.error(`Failed to record cron run "${job}":`, err);
  }
};

export interface CronRunSummary {
  job: CronJob;
  name: string;
  ok: boolean;
  detail: string;
  /** Null: it has never run. */
  ranAt: Date | null;
  lastOkAt: Date | null;
  /** Why it counts as late, in plain words; null when it is on time. */
  late: string | null;
}

/** A failed backup saves nothing, so its age counts from the last good one.
 *  Any other job that failed did run, and is reported as failed. */
const lateness = (
  job: CronJob,
  run: { ranAt: Date; lastOkAt?: Date | null } | undefined,
  now: Date
): string | null => {
  const { name, lateAfterHours } = JOBS[job];
  if (lateAfterHours === null) return null;
  const isBackup = job === 'database-backup';
  const last = isBackup ? run?.lastOkAt : run?.ranAt;
  if (!last)
    return isBackup ? 'There is no good database backup yet.' : `The job "${name}" has never run.`;
  if (now.getTime() - last.getTime() <= lateAfterHours * 3_600_000) return null;
  return isBackup
    ? `The last good database backup is from ${bangladeshDay(last)}.`
    : `The job "${name}" has not run since ${bangladeshDay(last)}.`;
};

/** Every job with its last run; a scheduled one that never ran is listed too. */
export const getCronRuns = async (now = new Date()): Promise<CronRunSummary[]> => {
  const runs = new Map((await CronRun.find().lean()).map((r) => [r._id, r]));
  return (Object.keys(JOBS) as CronJob[]).flatMap((job): CronRunSummary[] => {
    const run = runs.get(job);
    if (!run && JOBS[job].lateAfterHours === null) return [];
    return [
      {
        job,
        name: JOBS[job].name,
        ok: run?.ok ?? false,
        detail: run?.detail ?? 'It has never run.',
        ranAt: run?.ranAt ?? null,
        lastOkAt: run?.lastOkAt ?? null,
        late: lateness(job, run, now),
      },
    ];
  });
};

/**
 * LT-1: the prerendered pages are dated at build time (district timetables
 * keep this month and the next two, Ramadan calendars read the moon-sighting
 * records), so a fresh production build is requested once a month. This used
 * to be a GitHub schedule, which GitHub turns off after 60 days without a
 * commit on a public repo. VERCEL_DEPLOY_HOOK_URL is the same Deploy Hook
 * (branch main) the manual GitHub workflow uses; it is never logged.
 */
export const triggerRebuild = async (): Promise<CronResult> => {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  if (!hook) return { ok: false, detail: 'VERCEL_DEPLOY_HOOK_URL is not set: nothing deployed' };
  try {
    const res = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return { ok: false, detail: `Deploy hook answered ${res.status}` };
    return { ok: true, detail: 'Production deploy requested' };
  } catch (err) {
    const name = err instanceof Error ? err.name : 'Error';
    return { ok: false, detail: `Deploy hook unreachable (${name})` };
  }
};

/** At most one moon-record rebuild per this gap (R11a). A build reads the
 * records only near its end (prerender), several minutes after it starts, so
 * a second save inside the gap is still in the build already requested. */
export const MOON_REBUILD_MIN_GAP_MS = 3 * 60_000;

export interface MoonRebuildResult extends CronResult {
  /** False when a recent request already covers this change. */
  requested: boolean;
}

/**
 * R11a: saving or withdrawing a moon-sighting record rebuilds the prerendered
 * pages (Ramadan calendars, district timetables), so they follow within
 * minutes instead of waiting for the monthly rebuild. The same deploy hook as
 * the monthly job; each request is recorded in CronRun as 'moon-rebuild'
 * (Ops health shows it). Rate-limited by MOON_REBUILD_MIN_GAP_MS. Never
 * throws: the record is saved whatever happens here.
 */
export const requestMoonRebuild = async (now = new Date()): Promise<MoonRebuildResult> => {
  try {
    const last = await CronRun.findById('moon-rebuild').lean();
    if (last?.ok && now.getTime() - last.ranAt.getTime() < MOON_REBUILD_MIN_GAP_MS) {
      return {
        ok: true,
        requested: false,
        detail: `A rebuild was requested at ${last.ranAt.toISOString()}; it includes this change.`,
      };
    }
    const result = await triggerRebuild();
    await recordCronRun('moon-rebuild', result);
    return { ...result, requested: result.ok };
  } catch (err) {
    const name = err instanceof Error ? err.name : 'Error';
    return { ok: false, requested: false, detail: `Rebuild not requested (${name})` };
  }
};

const EMAIL_SENDERS: EmailSender[] = ['ansar', 'sadaqah', 'istiak'];

/**
 * LT-2: email-first sign-up and password reset depend on Zoho SMTP alone, so
 * once a day every configured sender logs in (nothing is sent). 'ansar' sends
 * the account emails, so it must be configured; the others only count when set.
 * /api/health/email turns a failed or missing run into a 503 for the status
 * page, which alerts by its own email, not through Zoho.
 */
export const checkEmailSenders = async (): Promise<CronResult> => {
  const checks = await Promise.all(EMAIL_SENDERS.map((s) => verifySender(s)));
  const parts = checks.map((c) =>
    c.ok === null
      ? `${c.sender} not configured`
      : c.ok
        ? `${c.sender} ok`
        : `${c.sender} FAILED (${c.error})`
  );
  const accountSender = checks.find((c) => c.sender === 'ansar');
  const ok = accountSender?.ok === true && checks.every((c) => c.ok !== false);
  return { ok, detail: parts.join('; ') };
};
