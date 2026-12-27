import mongoose, { Schema } from 'mongoose';

/**
 * Daily count of what went wrong on the server (NL3): answers of 500 and up,
 * and answers that took too long. Vercel Hobby keeps its logs for one hour,
 * so this is the only record of last night. Like ClientErrorDaily, one
 * counter per (UTC day, route pattern, message, place in the code, version).
 * No uid, address, query string or request body is stored.
 */
export interface IServerErrorDaily {
  /** UTC calendar day, YYYY-MM-DD. */
  day: string;
  kind: 'error' | 'slow';
  method: string;
  /** The route pattern, e.g. "/api/salat/:date". */
  route: string;
  status: number;
  /** Scrubbed; empty for a slow answer. */
  message: string;
  /** Our own file and line, e.g. "salat.service.ts:120", or "unknown". */
  where: string;
  version: string;
  count: number;
  firstSeen: Date;
  lastSeen: Date;
}

const serverErrorDailySchema = new Schema<IServerErrorDaily>({
  day: { type: String, required: true },
  kind: { type: String, required: true, enum: ['error', 'slow'] },
  method: { type: String, required: true },
  route: { type: String, required: true },
  status: { type: Number, required: true },
  message: { type: String, default: '' },
  where: { type: String, required: true },
  version: { type: String, required: true },
  count: { type: Number, required: true, default: 0 },
  firstSeen: { type: Date, required: true, default: Date.now },
  lastSeen: { type: Date, required: true, default: Date.now },
});

/** One counter per day + combination; also serves the per-day cap count. */
serverErrorDailySchema.index(
  { day: 1, kind: 1, method: 1, route: 1, status: 1, message: 1, where: 1, version: 1 },
  { unique: true }
);

/** Retention: 30 days. Built by `npm run sync-indexes` (autoIndex is off in
 *  production). */
serverErrorDailySchema.index({ firstSeen: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.model<IServerErrorDaily>('ServerErrorDaily', serverErrorDailySchema);
