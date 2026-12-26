import type { INaflDayPart, INaflEntry, NaflType } from '../models/SalatLog.js';

/**
 * The nafl of one Hijri day (P7-06). A Hijri day runs Maghrib to Maghrib and a prayer date
 * Fajr to Fajr, so a row holds two of them: its own date before Maghrib and the next date
 * after. `nafl.byDay` says which part belongs to which; `nafl` itself stays the prayer date's
 * total, as the Salat page, Noor and older clients read it. What no client gave a Hijri day
 * (the "rest" below) is only in the total: its day is not known and is never guessed.
 *
 * Pure functions: the services load and save the rows.
 */

/** The server's lowest count of a nafl entry. */
const MIN_RAKAT = 2;

export interface NaflState {
  completed: boolean;
  types: NaflType[];
  rakat: number;
}

interface Rest {
  types: NaflType[];
  rakat: number;
  any: boolean;
}

const sum = (parts: INaflDayPart[]): number => parts.reduce((s, p) => s + p.rakat, 0);
const kept = (p: INaflDayPart): boolean => p.types.length > 0 || p.rakat > 0;
const copy = (p: INaflDayPart): INaflDayPart => ({
  day: p.day,
  types: [...p.types],
  rakat: p.rakat,
  ...(p.completedAt ? { completedAt: p.completedAt } : {}),
});
export const partsOf = (nafl: INaflEntry | undefined): INaflDayPart[] =>
  nafl?.completed ? (nafl.byDay ?? []).map(copy) : [];

/** What the row holds beyond its parts. */
function restOf(nafl: INaflEntry | undefined): Rest {
  if (!nafl?.completed) return { types: [], rakat: 0, any: false };
  const parts = partsOf(nafl);
  const types = nafl.types.filter((t) => !parts.some((p) => p.types.includes(t)));
  const beyond = nafl.rakat - sum(parts);
  // Two rakat over parts that hold none is only the lowest count of an entry, not a rest.
  const lowest = parts.length > 0 && !types.length && nafl.rakat <= MIN_RAKAT;
  const rakat = lowest ? 0 : Math.max(0, beyond);
  return { types, rakat, any: parts.length === 0 || types.length > 0 || rakat > 0 };
}

/** Takes `over` rakat off the parts in this order, leaving one with a kind its two if it can. */
function takeOff(parts: INaflDayPart[], over: number): void {
  let left = over;
  for (const floorOf of [(p: INaflDayPart) => (p.types.length ? MIN_RAKAT : 0), () => 0]) {
    for (const p of parts) {
      if (left <= 0) return;
      const cut = Math.min(left, Math.max(0, p.rakat - floorOf(p)));
      p.rakat -= cut;
      left -= cut;
    }
  }
}

/** Removes the kinds not in `types`. Returns the parts that lost one; a part that lost its
 * last kind while others are kept has nothing left. */
function dropKinds(parts: INaflDayPart[], types: NaflType[]): INaflDayPart[] {
  return parts.filter((p) => {
    const left = p.types.filter((t) => types.includes(t));
    const lost = left.length < p.types.length;
    p.types = left;
    if (lost && !left.length && types.length) p.rakat = 0;
    return lost;
  });
}

function entry(
  before: INaflEntry | undefined,
  rest: Rest,
  parts: INaflDayPart[],
  at: Date
): INaflEntry {
  const byDay = parts.filter(kept).sort((a, b) => (a.day < b.day ? -1 : 1));
  if (!rest.any && !byDay.length) return { completed: false, types: [], rakat: MIN_RAKAT };
  const all = new Set<NaflType>([...rest.types, ...byDay.flatMap((p) => p.types)]);
  const old = before?.completed ? before.types : [];
  const types = [...old.filter((t) => all.has(t)), ...[...all].filter((t) => !old.includes(t))];
  const same =
    before?.completed === true && [...old].sort().join() === [...types].sort().join()
      ? before.completedAt
      : undefined;
  return {
    completed: true,
    types,
    rakat: Math.max(MIN_RAKAT, rest.rakat + sum(byDay)),
    completedAt: same ?? at,
    ...(byDay.length ? { byDay } : {}),
  };
}

/**
 * Sets the whole nafl of Hijri day `day`. `target` is the row the person is on now (new kinds
 * go there), `other` the second row the day touches. Returns both rows' new entries.
 */
export function setDay(
  target: INaflEntry | undefined,
  other: INaflEntry | undefined,
  day: string,
  next: NaflState,
  at: Date
): { target: INaflEntry; other: INaflEntry } {
  const [tParts, oParts] = [partsOf(target), partsOf(other)];
  const [tRest, oRest] = [restOf(target), restOf(other)];
  const elsewhere = (parts: INaflDayPart[]) => parts.filter((p) => p.day !== day);
  const save = (t: INaflDayPart[], o: INaflDayPart[]) => ({
    target: entry(target, tRest, [...elsewhere(tParts), ...t], at),
    other: entry(other, oRest, [...elsewhere(oParts), ...o], at),
  });
  if (!next.completed) return save([], []);

  const tOld = tParts.find((p) => p.day === day);
  const oPart = oParts.find((p) => p.day === day);
  const tPart: INaflDayPart = tOld ?? { day, types: [], rakat: 0 };
  const mine = oPart ? [tPart, oPart] : [tPart];
  const before = tPart.rakat;
  const losers = dropKinds(mine, next.types);
  const added = next.types.filter((t) => !mine.some((p) => p.types.includes(t)));
  tPart.types.push(...added);
  if (added.length || !tPart.completedAt) tPart.completedAt = at;

  const delta = next.rakat - sum(mine);
  if (delta > 0) {
    // The last kind of the evening was taken off by day: the bare mark stays with the evening.
    const holder = !next.types.length && !tOld && oPart ? oPart : tPart;
    holder.rakat += delta;
  } else takeOff([...losers, ...mine.filter((p) => !losers.includes(p))], -delta);

  // The same prayer already on this row without a Hijri day (an older client): it gets its
  // day now and is not counted a second time.
  const known = added.filter((t) => tRest.types.includes(t));
  const bare = tParts.length === 0 && tRest.any && tRest.types.length === 0;
  if (kept(tPart) && (known.length || bare)) {
    tRest.types = tRest.types.filter((t) => !known.includes(t));
    const gain = Math.max(0, tPart.rakat - before);
    tRest.rakat = Math.max(tRest.types.length ? MIN_RAKAT : 0, tRest.rakat - gain);
    tRest.any = tRest.types.length > 0 || tRest.rakat > 0;
  }
  return save([tPart], oPart ? [oPart] : []);
}

/**
 * The parts of a row whose TOTAL is set (the Salat page, older clients). `day` is the Hijri
 * day of the tap: a kind it adds goes there. Without it an added kind has no known day.
 */
export function partsAfterTotal(
  before: INaflEntry | undefined,
  next: NaflState,
  day: string | undefined,
  at: Date
): INaflDayPart[] {
  if (!next.completed) return [];
  const parts = partsOf(before);
  const old = before?.completed ? before : { types: [] as NaflType[], rakat: 0 };
  const freed = sum(parts);
  const losers = dropKinds(parts, next.types);
  const delta = next.rakat - old.rakat + (freed - sum(parts));
  const added = next.types.filter((t) => !old.types.includes(t));

  let target = parts.find((p) => p.day === day);
  if (day && (added.length || !before?.completed)) {
    if (!target) parts.push((target = { day, types: [], rakat: 0 }));
    target.types.push(...added.filter((t) => !target?.types.includes(t)));
    target.rakat = Math.max(MIN_RAKAT, target.rakat + delta);
    target.completedAt = at;
  } else if (delta > 0) {
    const only = parts.length === 1 && !restOf(before).any ? parts[0] : undefined;
    const holder = day ? (target ?? only) : undefined;
    if (holder) holder.rakat += delta;
  }

  // The parts can never hold more than the total, and a kind without a day keeps its two.
  const unknown = next.types.filter((t) => !parts.some((p) => p.types.includes(t))).length;
  const over = sum(parts) - Math.max(0, next.rakat - unknown * MIN_RAKAT);
  const rank = (p: INaflDayPart) =>
    losers.includes(p) ? 0 : !p.types.length ? 1 : p === target ? 3 : 2;
  takeOff(
    [...parts].sort((a, b) => rank(a) - rank(b)),
    over
  );
  return parts.filter(kept).sort((a, b) => (a.day < b.day ? -1 : 1));
}
