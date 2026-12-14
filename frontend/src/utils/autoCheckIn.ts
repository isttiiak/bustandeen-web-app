import type { CheckIn, CheckInCell, CheckInChange } from '../hooks/useSalatAuto.js';
import type { PrayerId } from '../hooks/useSalatLog.js';

export const FARD: readonly PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/**
 * One cell of the check-in as it is drawn:
 * - `ask`: marked by the app or waiting for the answer; a tap changes it
 * - `done` / `kaza` / `missed` / `open`: the person's own, shown only
 * - `excused`: Rayhanah; discreet mode draws it as `done`
 */
export type Cell = 'ask' | 'done' | 'kaza' | 'missed' | 'open' | 'excused';

export interface CheckInView {
  days: { date: string; cells: Record<PrayerId, Cell> }[];
  /** Marked as Done by the app, before the check-in date. */
  marked: number;
  /** Not marked until the answer. */
  waiting: number;
  /** Nothing is really asked: every prayer is the person's own, or excused. */
  empty: boolean;
}

/** Joins the server's check-in with the excused prayers, which only the app puts together
 * (hooks/useExcusedDays.ts). In discreet mode they count and look like prayers done. */
export function viewCheckIn(
  checkIn: CheckIn,
  excused: ReadonlyMap<string, readonly PrayerId[]>,
  discreet: boolean
): CheckInView {
  let marked = 0;
  let waiting = 0;
  let asked = 0;
  const days = checkIn.days.map(({ date, prayers }) => {
    const late = date >= checkIn.due;
    const cell = (p: PrayerId): Cell => {
      const raw: CheckInCell = prayers[p];
      const open = raw === 'pending' || raw === 'waiting';
      if (open && excused.get(date)?.includes(p)) {
        if (!discreet) return 'excused';
        if (late) waiting++;
        else marked++;
        return 'done';
      }
      if (raw === 'auto' || raw === 'waiting') {
        asked++;
        if (raw === 'waiting') waiting++;
        else marked++;
        return 'ask';
      }
      return raw === 'pending' ? 'open' : raw === 'completed' ? 'done' : raw;
    };
    return {
      date,
      cells: Object.fromEntries(FARD.map((p) => [p, cell(p)])) as Record<PrayerId, Cell>,
    };
  });
  return { days, marked, waiting, empty: asked === 0 };
}

export type Edits = ReadonlyMap<string, CheckInChange['status']>;
export const editKey = (date: string, prayer: PrayerId): string => `${date}|${prayer}`;

/** A tap: Done, then Kaza, then Miss, then Done again. */
export function tapCell(edits: Edits, key: string): Edits {
  const next = new Map(edits);
  const now = edits.get(key);
  if (!now) next.set(key, 'kaza');
  else if (now === 'kaza') next.set(key, 'missed');
  else next.delete(key);
  return next;
}

export const toChanges = (edits: Edits): CheckInChange[] =>
  [...edits].map(([key, status]) => {
    const [date = '', prayer = ''] = key.split('|');
    return { date, prayer: prayer as PrayerId, status };
  });
