import type { UpdatePrayerVars, UpdateNaflVars } from '../hooks/useSalatLog.js';
import { currentOutboxOwner } from './outboxOwner.js';

// Offline outbox for salat prayer/nafl updates. Unlike the zikr counter,
// salat status changes had zero local persistence — a network failure while
// tapping "Done" just silently rolled the optimistic UI back and lost the
// tap. This queues the PATCH so it can be replayed once the connection
// returns, instead of asking the user to notice and re-tap.
const STORAGE_KEY = 'bustandeen_salat_outbox';

interface QueuedPrayerOp {
  id: string;
  kind: 'prayer';
  vars: UpdatePrayerVars;
  queuedAt: number;
  /** uid that made the change; see utils/outboxOwner.ts. */
  owner?: string;
  /** Replays that failed with a "try again later" answer (P1-5): drives the backoff. */
  attempts?: number;
}
interface QueuedNaflOp {
  id: string;
  /** `nafl`: the total of a prayer date. `naflDay`: all of one Hijri day (vars.day). */
  kind: 'nafl' | 'naflDay';
  vars: UpdateNaflVars;
  queuedAt: number;
  owner?: string;
  attempts?: number;
}
export type QueuedSalatOp = QueuedPrayerOp | QueuedNaflOp;

// A manual union of two Omits (rather than `Omit<QueuedSalatOp, ...>`) so the
// discriminant stays tied to the right `vars` shape — Omit collapses a
// discriminated union into `{ kind: 'prayer' | 'nafl'; vars: A | B }`, which
// loses the correlation and breaks narrowing on `op.kind`.
type NewSalatOp =
  | Omit<QueuedPrayerOp, 'id' | 'queuedAt' | 'owner'>
  | Omit<QueuedNaflOp, 'id' | 'queuedAt' | 'owner'>;

function readQueue(): QueuedSalatOp[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as QueuedSalatOp[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedSalatOp[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    /* storage full — the optimistic UI is still correct in memory; the next
     * successful flush will just have less to replay than intended */
  }
}

// One queued op per (kind, date, target field) — a later tap on the same
// prayer/nafl entry replaces the earlier queued one rather than stacking,
// since each op already carries the FULL desired end state, not a delta.
function opKey(op: NewSalatOp): string {
  return op.kind === 'prayer'
    ? `prayer:${op.vars.date ?? ''}:${op.vars.prayer}`
    : // Before and after Maghrib are two Hijri days on one date: both taps must be sent.
      `${op.kind}:${op.vars.date ?? ''}:${op.vars.day ?? ''}`;
}

/** An edit of the same mark made while still offline is not a new moment (time audit h). */
function keepFirstMoment(op: NewSalatOp, earlier: QueuedSalatOp | undefined): NewSalatOp {
  if (op.kind === 'prayer' && earlier?.kind === 'prayer') {
    if (earlier.vars.status !== op.vars.status) return op;
    return { ...op, vars: { ...op.vars, prayedAt: earlier.vars.prayedAt ?? op.vars.prayedAt } };
  }
  if (op.kind !== 'prayer' && earlier && earlier.kind !== 'prayer') {
    const done = (v: UpdateNaflVars) => `${v.completed} ${[...v.types].sort().join()}`;
    if (done(earlier.vars) !== done(op.vars)) return op;
    const completedAt = earlier.vars.completedAt ?? op.vars.completedAt;
    return { ...op, vars: { ...op.vars, completedAt } };
  }
  return op;
}

/** The body to send for a queued op: one queued by an older version has no moment of its
 * own, so it gets the time it was queued. */
export function salatOpBody(op: QueuedSalatOp): UpdatePrayerVars | UpdateNaflVars {
  const at = new Date(op.queuedAt).toISOString();
  return op.kind === 'prayer'
    ? { ...op.vars, prayedAt: op.vars.prayedAt ?? at }
    : { ...op.vars, completedAt: op.vars.completedAt ?? at };
}

export function enqueueSalatOp(op: NewSalatOp): void {
  const key = opKey(op);
  const owner = currentOutboxOwner();
  const all = readQueue();
  const isSame = (q: QueuedSalatOp) => opKey(q) === key && q.owner === owner;
  const queue = all.filter((q) => !isSame(q));
  queue.push({
    ...keepFirstMoment(op, all.find(isSame)),
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    queuedAt: Date.now(),
    owner,
  } as QueuedSalatOp);
  writeQueue(queue);
}

export function peekSalatOutbox(): QueuedSalatOp[] {
  return readQueue();
}

export function removeSalatOp(id: string): void {
  writeQueue(readQueue().filter((op) => op.id !== id));
}

/** Counts one more failed replay of an op; returns the new total. */
export function bumpSalatOpAttempts(id: string): number {
  const queue = readQueue();
  const op = queue.find((q) => q.id === id);
  if (!op) return 1;
  op.attempts = (op.attempts ?? 0) + 1;
  writeQueue(queue);
  return op.attempts;
}

// Called on sign-out. Matches how the React Query cache and zikr store are
// already wiped on sign-out (see App.tsx) — a shared device must never let
// one account's unsynced writes flush into a different account's session.
export function clearSalatOutbox(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clean up if localStorage is unavailable */
  }
}
