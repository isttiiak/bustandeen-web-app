import CronRun from '../models/CronRun.js';
import EmailFailureLog from '../models/EmailFailureLog.js';
import { getStorageUsage } from './adminOps.service.js';
import { getClientErrorReport } from './clientError.service.js';
import { emailHealth } from './health.service.js';

const HOUR = 3_600_000;
/** One refused address is no broken mailbox. */
const EMAIL_FAILURES_MIN = 3;
const ERRORS_MIN = 20;
const ERRORS_TIMES = 3;
const ERROR_DAYS = 7;

/** Jobs that failed since the last look, so each failure is told once. */
const failedJobs = async (since: Date): Promise<string[]> => {
  const runs = await CronRun.find({
    _id: { $ne: 'admin-morning' },
    ok: false,
    ranAt: { $gt: since },
  }).lean();
  return runs.map((r) => `The scheduled job "${r._id}" failed: ${r.detail}`);
};

const missedEmailCheck = async (now: Date): Promise<string[]> => {
  const { state } = await emailHealth(now.getTime());
  return state === 'stale' || state === 'never-run'
    ? ['The daily check of the email logins did not run.']
    : [];
};

const fullStorage = async (): Promise<string[]> => {
  const { usedRatio, warn } = await getStorageUsage();
  return warn ? [`The database is ${Math.round(usedRatio * 100)}% full.`] : [];
};

const failedEmails = async (now: Date): Promise<string[]> => {
  const n = await EmailFailureLog.countDocuments({
    createdAt: { $gt: new Date(now.getTime() - 24 * HOUR) },
  });
  return n >= EMAIL_FAILURES_MIN ? [`${n} emails could not be sent in the last 24 hours.`] : [];
};

/** The last whole day (UTC, as they are counted) against the week before it. */
const moreAppErrors = async (now: Date): Promise<string[]> => {
  const { daily } = await getClientErrorReport(ERROR_DAYS + 2, now);
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 24 * HOUR).toISOString().slice(0, 10);
  const count = daily.find((d) => d.day === yesterday)?.count ?? 0;
  const before = daily.filter((d) => d.day !== today && d.day !== yesterday);
  const usual = before.reduce((sum, d) => sum + d.count, 0) / ERROR_DAYS;
  return count >= ERRORS_MIN && count >= usual * ERRORS_TIMES
    ? [
        `The app reported ${count} errors on visitors' devices yesterday; ${Math.round(usual)} a day is usual.`,
      ]
    : [];
};

/** What the Servant should hear about (N13), in plain words. `since` is the
 *  last look. A check that fails is itself on the list, never silence. */
export const findOpsProblems = async (now: Date, since: Date): Promise<string[]> => {
  const checks: [name: string, check: Promise<string[]>][] = [
    ['scheduled jobs', failedJobs(since)],
    ['daily email check', missedEmailCheck(now)],
    ['database storage', fullStorage()],
    ['sent emails', failedEmails(now)],
    ['app errors', moreAppErrors(now)],
  ];
  const results = await Promise.all(
    checks.map(([name, check]) =>
      check.catch((err: unknown) => {
        console.error(`Ops check "${name}" failed:`, err);
        return [`The ${name} could not be checked.`];
      })
    )
  );
  return results.flat();
};
