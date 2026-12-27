import mongoose from 'mongoose';
import CronRun from '../models/CronRun.js';
import type { CronJob } from './cron.service.js';

/**
 * LT-3: /api/health answers without the database, so a database outage never
 * reached the status page. This deep check pings MongoDB and reads one
 * collection's metadata. The result is cached for a few seconds, so the public
 * route cannot be used to load the database, and it never says why it failed
 * (the reason is logged instead).
 */
export interface DbHealth {
  ok: boolean;
  latencyMs: number | null;
}

const CACHE_MS = 15_000;
const TIMEOUT_MS = 5_000;

let cached: { at: number; result: DbHealth } | null = null;

const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(timer);
        reject(e instanceof Error ? e : new Error(String(e)));
      }
    );
  });

const probe = async (): Promise<DbHealth> => {
  const db = mongoose.connection.db;
  if (!db) {
    console.error('Deep health: MongoDB is not connected');
    return { ok: false, latencyMs: null };
  }
  // Do not trust readyState alone: Mongoose flips it to disconnected the moment
  // a heartbeat misses (a Fluid instance thawing after idle, an Atlas primary
  // step-down), while the driver reconnects within a second. The ping below
  // waits for that reconnect, so only a real outage (no answer in TIMEOUT_MS)
  // reports down. Overnight 2026-10-16 the old readyState check sent
  // repeated false "Database down" alerts.
  const start = Date.now();
  try {
    await withTimeout(
      (async () => {
        await db.admin().ping();
        await db.collection('users').estimatedDocumentCount();
      })(),
      TIMEOUT_MS
    );
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    console.error('Deep health: MongoDB check failed:', err instanceof Error ? err.message : err);
    return { ok: false, latencyMs: null };
  }
};

export const checkDatabase = async (now = Date.now()): Promise<DbHealth> => {
  if (cached && now - cached.at < CACHE_MS) return cached.result;
  const result = await probe();
  cached = { at: Date.now(), result };
  return result;
};

/** Tests only. */
export const resetDbHealthCache = (): void => {
  cached = null;
};

/** A daily job fires within its hour on Vercel Hobby; past this the check is stale. */
const JOB_MAX_AGE_MS = 36 * 60 * 60 * 1000;

export type JobHealthState = 'ok' | 'failed' | 'stale' | 'never-run';

/** The last run of a daily job, for the status page. Says only the state; what
 *  went wrong is in Admin, Ops health. Watched from outside: the email check
 *  (LT-2), and 'admin-morning' (NL2), which is the job that reports all the
 *  others, so nobody inside would notice when it stops. */
export const jobHealth = async (
  job: CronJob,
  now = Date.now()
): Promise<{ state: JobHealthState; checkedAt: Date | null }> => {
  const run = await CronRun.findById(job).lean();
  if (!run) return { state: 'never-run', checkedAt: null };
  if (now - run.ranAt.getTime() > JOB_MAX_AGE_MS) return { state: 'stale', checkedAt: run.ranAt };
  return { state: run.ok ? 'ok' : 'failed', checkedAt: run.ranAt };
};
