import mongoose from 'mongoose';
import { sharedCounter } from '../middleware/mongoRateLimitStore.js';
import ServerErrorDaily, { type IServerErrorDaily } from '../models/ServerErrorDaily.js';
import { mailAdmin, opsAlertAdmins } from './adminNotify.service.js';
import { scrubMessage } from './clientError.service.js';

/** At most this many counter documents per UTC day. */
const MAX_DAILY_KEYS = 500;
const OP_TIMEOUT_MS = 5_000;

export interface ServerProblem {
  kind: IServerErrorDaily['kind'];
  method: string;
  route: string;
  status: number;
  message: string;
  stack?: string;
  version: string;
}

/** A library may repeat what a person typed or an id: quoted text and long
 *  ids go, besides what scrubMessage takes out. */
export const scrubServerMessage = (raw: string): string =>
  scrubMessage(
    raw.replace(/"[^"]*"/g, '"…"').replace(/\b(?=[\w-]*\d)[A-Za-z0-9_-]{20,}\b/g, '<id>')
  );

/** The first line of the stack that is our own code: "salat.service.ts:120". */
export const codePlace = (stack: string | undefined): string => {
  const line = stack
    ?.split('\n')
    .find((l) => /:\d+:\d+\)?$/.test(l) && !/node_modules|node:/.test(l));
  const [, file, at] = line?.match(/([\w.-]+):(\d+):\d+\)?$/) ?? [];
  return file ? `${file}:${at}` : 'unknown';
};

const BURST = 10;
const BURST_MINUTES = 10;
const recentErrors = sharedCounter('serverErrorBurst', BURST_MINUTES * 60_000);
const alertsThisHour = sharedCounter('serverErrorAlert', 3_600_000);

/** Many errors at once cannot wait for the morning email. Once an hour at most.
 *  Not from a preview deployment: those break while we work on them. */
const alertOnBurst = async (problem: Omit<ServerProblem, 'stack'>, where: string) => {
  if (process.env.VERCEL_ENV === 'preview') return;
  if ((await recentErrors()) < BURST || (await alertsThisHour()) > 1) return;
  const { method, route, status, message } = problem;
  await Promise.all(
    (await opsAlertAdmins()).map(({ email }) =>
      mailAdmin({
        to: email,
        subject: 'Bustandeen has many server errors right now',
        lines: [
          `The server failed at least ${BURST} times in the last ${BURST_MINUTES} minutes.`,
          `The latest: ${method} ${route} answered ${status}: ${message} (${where}).`,
          'Ops health lists them all. You get this email at most once an hour.',
        ],
        page: '/admin/ops-health',
      })
    )
  );
};

/** Counts one problem in today's (UTC) record. Without a database nothing is
 *  kept, and nothing waits for it: the outside monitor reports that case. */
export const recordServerProblem = async (
  { stack, ...problem }: ServerProblem,
  now = new Date()
): Promise<void> => {
  if (mongoose.connection.readyState !== 1) return;
  const message = problem.kind === 'slow' ? '' : scrubServerMessage(problem.message);
  const where = codePlace(stack);
  const key = { ...problem, message, where, day: now.toISOString().slice(0, 10) };
  const update = { $inc: { count: 1 }, $set: { lastSeen: now } };
  const count = () => ServerErrorDaily.updateOne(key, update).maxTimeMS(OP_TIMEOUT_MS);

  const known = (await count()).matchedCount > 0;
  if (!known && (await ServerErrorDaily.countDocuments({ day: key.day })) < MAX_DAILY_KEYS) {
    try {
      await ServerErrorDaily.updateOne(
        key,
        { ...update, $setOnInsert: { firstSeen: now } },
        { upsert: true }
      );
    } catch (err) {
      // Two instances inserting the same new key at once: retry as an increment.
      if ((err as { code?: number }).code !== 11000) throw err;
      await count();
    }
  }
  if (problem.kind === 'error') await alertOnBurst({ ...problem, message }, where);
};

type Grouped = Pick<
  IServerErrorDaily,
  'kind' | 'method' | 'route' | 'status' | 'message' | 'where' | 'version'
>;
const group = (...names: (keyof Grouped)[]) => Object.fromEntries(names.map((n) => [n, `$${n}`]));

/** The last `days` UTC days: errors per day, the most frequent ones, and the
 *  routes that were slow most often. */
export const getServerErrorReport = async (days = 7, now = new Date()) => {
  const sinceDay = new Date(now.getTime() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const match = (kind: IServerErrorDaily['kind']) => ({
    $match: { day: { $gte: sinceDay }, kind },
  });
  const totals = {
    count: { $sum: '$count' },
    days: { $addToSet: '$day' },
    lastSeen: { $max: '$lastSeen' },
  };
  const most = [{ $sort: { count: -1 as const } }, { $limit: 50 }];
  type Row<K extends keyof Grouped> = {
    _id: Pick<Grouped, K>;
    count: number;
    days: string[];
    lastSeen: Date;
  };
  const flat = <K extends keyof Grouped>({ _id, ...row }: Row<K>) => ({
    ..._id,
    ...row,
    days: row.days.length,
  });
  const [daily, top, slow] = await Promise.all([
    ServerErrorDaily.aggregate<{ _id: string; count: number }>([
      match('error'),
      { $group: { _id: '$day', count: { $sum: '$count' } } },
      { $sort: { _id: 1 } },
    ]),
    ServerErrorDaily.aggregate<
      Row<'method' | 'route' | 'status' | 'message' | 'where' | 'version'>
    >([
      match('error'),
      {
        $group: {
          _id: group('method', 'route', 'status', 'message', 'where', 'version'),
          ...totals,
        },
      },
      ...most,
    ]),
    ServerErrorDaily.aggregate<Row<'method' | 'route'>>([
      match('slow'),
      { $group: { _id: group('method', 'route'), ...totals } },
      ...most,
    ]),
  ]);
  return {
    sinceDay,
    daily: daily.map((d) => ({ day: d._id, count: d.count })),
    top: top.map(flat),
    slow: slow.map(flat),
  };
};
