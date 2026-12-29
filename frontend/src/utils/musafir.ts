// Musafir mode — the traveller's companion.
//
// A journey (safar) changes a Muslim's worship: the four-rak'ah prayers are
// shortened to two (qaṣr), prayers may be joined (jamʿ), fasting may be
// postponed, wiping over socks stretches to three days, and the traveller's
// du'a is answered. This module holds the journey state plus every ruling and
// du'a the /musafir page and the salat tracker show.
//
// AUTHENTICITY POLICY (same as sunnahGuide.ts / fastingRules.ts): Quran or
// ṣaḥīḥ/ḥasan hadith only, each with its exact number and a sunnah.com /
// quran.com link. Where the madhabs genuinely differ (distance, how long a
// stay keeps you a traveller, whether jamʿ is allowed) BOTH positions are
// shown and the user picks theirs; the app never pretends one is the only view.
// References cross-checked against sunnah.com listings on 2026-09-25.
//
// State lives in plain localStorage (read synchronously on render, like
// salatPrefs.ts) and is in prefsSync's SYNCED_KEYS, so starting a journey on
// the phone also shows it on the laptop.

import { useEffect, useState } from 'react';
import type { PrayerId } from '../hooks/useSalatLog.js';
import { addDaysYmd, getAsrMadhab, calcPrayerTimesForDay } from '@bustandeen/core';

// ─── journey state ──────────────────────────────────────────────────────────

/** Which fiqh position the traveller follows on the points where schools differ. */
export type MusafirSchool = 'majority' | 'hanafi';

export interface MusafirState {
  active: boolean;
  /** Tracking day (YYYY-MM-DD) the journey began. */
  startedAt: string;
  /** The last prayer of `startedAt` that was prayed at home, before setting
   * out. Travel rulings apply from the prayer after it. Unset = the whole
   * start day is a travel day. (Set after the fact for a sudden trip.) */
  startAfter?: PrayerId;
  /** Optional free text — "Chattogram", "Umrah", "Grandma's village". */
  destination?: string;
  /** Days the traveller intends to stay at the destination (0 = unknown / keeps moving). */
  plannedStay?: number;
  school: MusafirSchool;
  /** Where the person settled long enough to be a resident (oldest first). The last one is
   * open (no `to`) until they set out again. */
  stays?: MusafirStay[];
}

/**
 * A stay as a resident inside a journey: an intended stay of `residentAfterDays` or more ends
 * the travel rulings from arrival until setting out again (see SCHOOLS). Its prayers are
 * neither shortened nor joined.
 */
export interface MusafirStay {
  /** The day of arrival. */
  from: string;
  /** The last prayer of `from` prayed on the road. Unset = there before Fajr. */
  after?: PrayerId;
  /** The day of setting out again; unset while still there. */
  to?: string;
  /** The last prayer of `to` prayed there. Unset = left before Fajr. */
  toAfter?: PrayerId;
}

/** A turning point between two prayers: the day, and the last prayer before it.
 * No prayer = before that day's Fajr. */
export interface PrayerMoment {
  date: string;
  last?: PrayerId;
}

export interface PastJourney {
  from: string;
  to: string;
  destination?: string;
  days: number;
  /** Last prayer of `from` prayed at home (see MusafirState.startAfter). */
  startAfter?: PrayerId;
  /** Last prayer of `to` still prayed as a traveller; the rest of that day
   * was at home. Unset (older records) = the whole return day counts. */
  endAfter?: PrayerId;
  /** Unset on journeys filed before v5.249.0. */
  school?: MusafirSchool;
  stays?: MusafirStay[];
  /** Added or changed by hand: the range of prayers (see `pointOf`) that were travel prayers
   * while the journey was on, [0, 0] when it never was. Unset = all of it. */
  live?: [number, number];
}

export const MUSAFIR_KEY = 'bustandeen_musafir';
export const MUSAFIR_HISTORY_KEY = 'bustandeen_musafir_history';
const MUSAFIR_SCHOOL_KEY = 'bustandeen_musafir_school';
const DUAS_SAID_KEY = 'bustandeen_musafir_duas_said';
const CHANGE_EVENT = 'bustandeen-musafir-change';
const HISTORY_LIMIT = 60;
/** The server refuses a synced setting over 4,000 characters, and with it every other setting
 * of the same save. The oldest journeys go first. */
const HISTORY_MAX_CHARS = 3600;
const STAYS_LIMIT = 8;

/** The view chosen in Musafir settings. Until one is: Ḥanafī users already chose ʿAṣr = Ḥanafī
 * in Prayer Tracker settings, so they start there. */
export function defaultSchool(): MusafirSchool {
  const chosen = readKey(MUSAFIR_SCHOOL_KEY);
  if (chosen === 'hanafi' || chosen === 'majority') return chosen;
  return getAsrMadhab() === 'hanafi' ? 'hanafi' : 'majority';
}

/** Chooses the view for every journey from now on, the one going on included. Journeys already
 * in the history keep theirs, and no prayer log is touched. */
export function setMusafirSchool(school: MusafirSchool): void {
  try {
    localStorage.setItem(MUSAFIR_SCHOOL_KEY, school);
  } catch {
    /* private mode */
  }
  if (getMusafir()) updateMusafir({ school });
  else window.dispatchEvent(new Event(CHANGE_EVENT));
}

function isDate(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function getMusafir(): MusafirState | null {
  try {
    const raw = localStorage.getItem(MUSAFIR_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<MusafirState>;
    if (!p || p.active !== true || !isDate(p.startedAt)) return null;
    return {
      active: true,
      startedAt: p.startedAt,
      startAfter:
        typeof p.startAfter === 'string' &&
        (PRAYER_ORDER as readonly string[]).includes(p.startAfter)
          ? p.startAfter
          : undefined,
      destination:
        typeof p.destination === 'string' ? p.destination.slice(0, 60) || undefined : undefined,
      plannedStay:
        typeof p.plannedStay === 'number' && p.plannedStay >= 0
          ? Math.min(365, Math.round(p.plannedStay))
          : undefined,
      school: p.school === 'hanafi' ? 'hanafi' : 'majority',
      ...staysOf(p.stays),
    };
  } catch {
    return null;
  }
}

/** The stays of a stored journey, bad ones left out; no key when there are none. */
function staysOf(raw: unknown): { stays?: MusafirStay[] } {
  if (!Array.isArray(raw)) return {};
  const stays = (raw as (Partial<MusafirStay> | null)[])
    .filter((x) => isDate(x?.from) && (x?.to === undefined || isDate(x.to)))
    .map((x) => ({
      from: x!.from!,
      ...(isPrayerId(x!.after) ? { after: x!.after } : {}),
      ...(x!.to ? { to: x!.to } : {}),
      ...(x!.to && isPrayerId(x!.toAfter) ? { toAfter: x!.toAfter } : {}),
    }));
  return stays.length > 0 ? { stays } : {};
}

function writeMusafir(state: MusafirState | null): void {
  try {
    // Written as an inactive record rather than removed, so prefsSync carries
    // "journey ended" to the other devices too (a removal is never pushed).
    localStorage.setItem(MUSAFIR_KEY, JSON.stringify(state ?? { active: false }));
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function startMusafir(opts: {
  today: string;
  /** Defaults to `today`; may be earlier for a trip logged after the fact. */
  startedAt?: string;
  startAfter?: PrayerId;
  destination?: string;
  plannedStay?: number;
  school: MusafirSchool;
}): void {
  const startedAt = opts.startedAt && opts.startedAt <= opts.today ? opts.startedAt : opts.today;
  rememberHomePlace();
  writeMusafir({
    active: true,
    startedAt,
    startAfter: opts.startAfter,
    destination: opts.destination?.trim().slice(0, 60) || undefined,
    plannedStay: opts.plannedStay,
    school: opts.school,
  });
}

export function updateMusafir(patch: Partial<Omit<MusafirState, 'active'>>): void {
  const cur = getMusafir();
  if (!cur) return;
  writeMusafir({ ...cur, ...patch });
}

/** Turns the mode off without filing a journey: it was turned on by mistake. */
export function discardMusafir(): void {
  if (!getMusafir()) return;
  writeMusafir(null);
  dropUnneededHomePlace();
}

function writeHistory(history: PastJourney[]): void {
  const kept = history.slice(0, HISTORY_LIMIT);
  while (kept.length > 1 && JSON.stringify(kept).length > HISTORY_MAX_CHARS) kept.pop();
  try {
    localStorage.setItem(MUSAFIR_HISTORY_KEY, JSON.stringify(kept));
  } catch {
    /* private mode */
  }
}

/**
 * Ends the journey, files it in the history and returns it. `at`: the last prayer prayed on
 * the journey; by default the one before the prayer running now, which is prayed at home.
 * Without a place that is not known, and the whole return day counts. A journey that ends
 * before any prayer of it is not filed.
 */
export function endMusafir(
  today: string,
  at: PrayerMoment | null = suggestMoment(today)
): PastJourney | null {
  const cur = getMusafir();
  if (!cur) return null;
  // Home before Fajr: the last travel prayer was ʿIshāʾ of the evening before.
  const end: PrayerMoment = !at
    ? { date: today }
    : at.last
      ? at
      : { date: addDaysYmd(at.date, -1), last: 'isha' };
  const endPoint = pointOf(end.date, end.last ?? 'isha');
  if (endPoint <= upTo(cur.startedAt, cur.startAfter)) {
    writeMusafir(null);
    dropUnneededHomePlace();
    return null;
  }
  const stays = (cur.stays ?? [])
    .filter((x) => (x.to || staysAsResident(cur)) && upTo(x.from, x.after) < endPoint)
    .map((x) => (x.to ? x : { ...x, to: end.date, toAfter: end.last ?? 'isha' }));
  const trip: PastJourney = {
    from: cur.startedAt,
    to: end.date,
    destination: cur.destination,
    days: journeyDay(cur, end.date),
    startAfter: cur.startAfter,
    endAfter: end.last,
    school: cur.school,
    ...(stays.length > 0 ? { stays } : {}),
  };
  writeHistory([trip, ...getMusafirHistory()]);
  writeMusafir(null);
  dropUnneededHomePlace();
  return trip;
}

/** Takes back an ending: the journey goes on as it was and leaves the history. */
export function resumeMusafir(before: MusafirState, trip: PastJourney | null): void {
  if (getMusafir()) return;
  const history = getMusafirHistory();
  if (trip && history[0]?.from === trip.from && history[0].to === trip.to) {
    writeHistory(history.slice(1));
  }
  if (!homePlace()) rememberHomePlace();
  writeMusafir(before);
}

/** Arrived where the person will stay as a resident: full prayers after `at`. */
export function arriveMusafir(at: PrayerMoment): void {
  const cur = getMusafir();
  if (!cur) return;
  const past = (cur.stays ?? []).filter((x) => x.to);
  const before = past[past.length - 1];
  // Never before the journey began, nor before the last stay ended.
  const floor: PrayerMoment = before
    ? { date: before.to!, last: before.toAfter }
    : { date: cur.startedAt, last: cur.startAfter };
  const from = upTo(at.date, at.last) < upTo(floor.date, floor.last) ? floor : at;
  const stay: MusafirStay = { from: from.date, ...(from.last ? { after: from.last } : {}) };
  writeMusafir({ ...cur, stays: [...past, stay].slice(-STAYS_LIMIT) });
}

/** Setting out again, onward or home: travel prayers after `at`. */
export function departMusafir(at: PrayerMoment): void {
  const cur = getMusafir();
  const open = cur && openStay(cur);
  if (!cur || !open) return;
  const past = (cur.stays ?? []).filter((x) => x.to);
  // Left before any prayer there: there was no stay.
  const held = upTo(at.date, at.last) > upTo(open.from, open.after);
  const closed = { ...open, to: at.date, ...(at.last ? { toAfter: at.last } : {}) };
  const { stays: _old, ...rest } = cur;
  const stays = held ? [...past, closed] : past;
  // The stay is over, so its length says nothing about the road ahead.
  writeMusafir({ ...rest, plannedStay: 0, ...(stays.length > 0 ? { stays } : {}) });
}

/** Remove one past journey (by its position in the history list). Its days
 * then stop counting as travel days, e.g. for travel kaza. */
export function deleteMusafirJourney(index: number): void {
  const history = getMusafirHistory();
  if (index < 0 || index >= history.length) return;
  history.splice(index, 1);
  writeHistory(history);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** A past journey as the form holds it. An `end` without `last` = home before Fajr. */
export interface JourneyDraft {
  start: PrayerMoment;
  end: PrayerMoment;
  destination?: string;
  school: MusafirSchool;
  /** Closed stays as a resident. */
  stays: MusafirStay[];
}
export type JourneyProblem = 'date' | 'future' | 'order' | 'overlap' | 'stay' | 'full';

/** The prayers of a journey: after the first number, up to and including the second. */
const rangeOf = (j: PastJourney): [number, number] => [
  upTo(j.from, j.startAfter),
  pointOf(j.to, j.endAfter ?? 'isha'),
];

const isRealDate = (v: unknown): v is string => isDate(v) && addDaysYmd(v, 0) === v;

/**
 * Files a journey after the fact, or changes one already filed (`original`). Returns what is
 * wrong, or null once saved. Prayer logs are never touched: what is marked stays as it is, and
 * only missed or unmarked prayers of these days read as travel prayers.
 */
export function savePastJourney(
  draft: JourneyDraft,
  today: string,
  original: PastJourney | null = null
): JourneyProblem | null {
  const { start, stays } = draft;
  const dates = [start.date, draft.end.date, ...stays.flatMap((x) => [x.from, x.to])];
  if (!dates.every(isRealDate)) return 'date';
  if (dates.some((d) => d! > today)) return 'future';
  const end: PrayerMoment = draft.end.last
    ? draft.end
    : { date: addDaysYmd(draft.end.date, -1), last: 'isha' };
  const trip: PastJourney = {
    from: start.date,
    to: end.date,
    destination: draft.destination?.trim().slice(0, 60) || undefined,
    days: Math.max(1, dayNumber(end.date) - dayNumber(start.date) + 1),
    startAfter: start.last,
    endAfter: end.last,
    school: draft.school,
    ...(stays.length > 0 ? { stays } : {}),
  };
  const [first, last] = rangeOf(trip);
  if (last <= first) return 'order';

  let edge = first;
  for (const x of stays) {
    const from = upTo(x.from, x.after);
    const to = upTo(x.to!, x.toAfter);
    if (from < edge || to <= from || to > last) return 'stay';
    edge = to;
  }

  const same = (j: PastJourney) =>
    !!original &&
    j.from === original.from &&
    j.to === original.to &&
    j.startAfter === original.startAfter;
  const others = getMusafirHistory().filter((j) => !same(j));
  const now = getMusafir();
  if (
    (now && last > upTo(now.startedAt, now.startAfter)) ||
    others.some((j) => {
      const [a, b] = rangeOf(j);
      return first < b && a < last;
    })
  )
    return 'overlap';

  if (!original) trip.live = [0, 0];
  else {
    const was = rangeOf(original);
    if (original.live) trip.live = original.live;
    else if (was[0] !== first || was[1] !== last) trip.live = was;
  }
  const next = [...others, trip].sort((a, b) => rangeOf(b)[0] - rangeOf(a)[0]);
  // Never push an older journey out without a word: this one was asked for.
  if (next.length > HISTORY_LIMIT || JSON.stringify(next).length > HISTORY_MAX_CHARS) return 'full';
  writeHistory(next);
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return null;
}

export function getMusafirHistory(): PastJourney[] {
  try {
    const raw = localStorage.getItem(MUSAFIR_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? (parsed as PastJourney[])
          .filter((j) => isDate(j?.from) && isDate(j?.to))
          .map(({ stays, live, ...j }) => ({
            ...j,
            ...(Array.isArray(live) && live.length === 2 && live.every(Number.isFinite)
              ? { live }
              : {}),
            startAfter: isPrayerId(j.startAfter) ? j.startAfter : undefined,
            endAfter: isPrayerId(j.endAfter) ? j.endAfter : undefined,
            ...staysOf(stays),
          }))
      : [];
  } catch {
    return [];
  }
}

/** Live journey state — re-renders on start/update/end from any component. */
export function useMusafir(): MusafirState | null {
  const [state, setState] = useState<MusafirState | null>(() => getMusafir());
  useEffect(() => {
    const sync = () => setState(getMusafir());
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);
  return state;
}

const dayNumber = (d: string): number =>
  Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000);

// Every prayer has a number, five a day in the order they fall, so "from after ʿAṣr on the 3rd
// until Fajr on the 7th" is a plain range.
const pointOf = (date: string, prayer: PrayerId): number =>
  dayNumber(date) * 5 + PRAYER_ORDER.indexOf(prayer);
/** The number of the last prayer before a turning point. */
const upTo = (date: string, last?: PrayerId): number =>
  last ? pointOf(date, last) : dayNumber(date) * 5 - 1;

const inStay = (stay: MusafirStay, point: number): boolean =>
  point > upTo(stay.from, stay.after) && (!stay.to || point <= upTo(stay.to, stay.toAfter));

/** 1-based day of the journey ("Day 1" is the day you set out). */
export function journeyDay(state: MusafirState, today: string): number {
  return Math.max(1, dayNumber(today) - dayNumber(state.startedAt) + 1);
}

/** Fard prayers in the order they fall in a tracking day. */
export const PRAYER_ORDER: readonly PrayerId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/**
 * Is this one prayer a travel prayer? Days after the start day: all of them.
 * The start day: only the prayers after `startAfter` (the last one prayed at
 * home). Days before the journey: none. Prayers of a stay as a resident: none.
 */
export function musafirAppliesTo(
  state: MusafirState | null,
  date: string,
  prayer: PrayerId
): boolean {
  if (!state?.active) return false;
  const point = pointOf(date, prayer);
  if (point <= upTo(state.startedAt, state.startAfter)) return false;
  // An open stay counts only while the planned length still makes a resident.
  return !state.stays?.some((x) => (x.to || staysAsResident(state)) && inStay(x, point));
}

/** The stay going on now, when it makes the person a resident; null on the road. */
export function openStay(state: MusafirState | null): MusafirStay | null {
  if (!state || !staysAsResident(state)) return null;
  return state.stays?.find((x) => !x.to) ?? null;
}

/** On a journey and not settled anywhere: the traveller's concessions apply now. */
export const isTravellerNow = (state: MusafirState | null): boolean => !!state && !openStay(state);

const isPrayerId = (v: unknown): v is PrayerId =>
  typeof v === 'string' && (PRAYER_ORDER as readonly string[]).includes(v);

/**
 * Was this prayer (on this day) a travel prayer, on the current journey or any
 * remembered past one? Used to recognise a missed prayer as a travel kaza.
 */
export function wasTravelPrayer(
  state: MusafirState | null,
  history: PastJourney[],
  date: string,
  prayer: PrayerId
): boolean {
  return musafirAppliesTo(state, date, prayer) || !!pastJourneyOf(history, date, prayer);
}

/** The past journey this prayer was a travel prayer of. */
export function pastJourneyOf(
  history: PastJourney[],
  date: string,
  prayer: PrayerId
): PastJourney | null {
  const point = pointOf(date, prayer);
  return (
    history.find(
      (j) =>
        point > upTo(j.from, j.startAfter) &&
        point <= pointOf(j.to, j.endAfter ?? 'isha') &&
        !j.stays?.some((x) => inStay(x, point))
    ) ?? null
  );
}

/** Was the journey on when this prayer was due? Not for days added by hand later: what was
 * marked on those, by the person or automatically, stays as it was. */
export function wasLiveTravelPrayer(
  history: PastJourney[],
  date: string,
  prayer: PrayerId
): boolean {
  const j = pastJourneyOf(history, date, prayer);
  const point = pointOf(date, prayer);
  return !!j && (!j.live || (point > j.live[0] && point <= j.live[1]));
}

// ─── making up a travel prayer (kaza) ───────────────────────────────────────

/**
 * How many rak'ahs a missed TRAVEL prayer is made up with, once back home.
 * While still travelling everyone agrees: 2. At home the schools differ:
 * - 'short' (2): Ḥanafī, Mālikī, the old Shāfiʿī view; the make-up follows the
 *   prayer as it was owed.
 * - 'full' (4): the later Shāfiʿī and the Ḥanbalī view; shortening is a
 *   concession of travel, and the travel is over.
 * A prayer missed AT HOME is made up in full, even on a journey.
 */
export type TravelKazaRule = 'short' | 'full';
const MUSAFIR_KAZA_RULE_KEY = 'bustandeen_musafir_kaza_rule';

export function getTravelKazaRule(): TravelKazaRule {
  try {
    return localStorage.getItem(MUSAFIR_KAZA_RULE_KEY) === 'full' ? 'full' : 'short';
  } catch {
    return 'short';
  }
}

export function setTravelKazaRule(rule: TravelKazaRule): void {
  try {
    localStorage.setItem(MUSAFIR_KAZA_RULE_KEY, rule);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Rak'ahs to pray when making up a travel prayer now. */
export function travelKazaRakat(
  prayer: PrayerId,
  travellingNow: boolean,
  rule: TravelKazaRule
): number {
  if (!isQasrPrayer(prayer)) return FARD_RAKAT[prayer];
  return travellingNow || rule === 'short' ? 2 : 4;
}

/** Does Musafir mode apply to any prayer of this tracking day? */
export function musafirAppliesOn(state: MusafirState | null, date: string): boolean {
  return PRAYER_ORDER.some((p) => musafirAppliesTo(state, date, p));
}

/**
 * Where the day stands: how many of the five prayers are over (`over`), and the one whose time
 * is running, if any (between sunrise and Ẓuhr there is none). Null when it cannot be known:
 * no saved place, or a sun that does not set.
 */
export function prayersNow(
  date: string,
  now: Date = new Date()
): { over: number; running: PrayerId | null } | null {
  try {
    const raw = localStorage.getItem('bustandeen_location');
    if (!raw) return null;
    const loc = JSON.parse(raw) as { latitude: number; longitude: number };
    const times = calcPrayerTimesForDay(loc.latitude, loc.longitude, date);
    if ([...PRAYER_ORDER, 'sunrise' as const].some((p) => Number.isNaN(times[p].getTime())))
      return null;
    const begun = PRAYER_ORDER.filter((p) => times[p] <= now).length;
    if (begun === 1 && now >= times.sunrise) return { over: 1, running: null };
    return { over: Math.max(0, begun - 1), running: PRAYER_ORDER[begun - 1] ?? null };
  } catch {
    return null;
  }
}

/**
 * Best guess for a turning point that is happening right now (setting out, arriving, coming
 * home): the prayer whose time is running is still to be prayed, so the last one before it is
 * the one that came earlier, unless `done` says the running one is prayed already. Null when
 * it cannot be known (see `prayersNow`). The person can always correct it.
 */
export function suggestMoment(
  date: string,
  now: Date = new Date(),
  done: (p: PrayerId) => boolean = () => false
): PrayerMoment | null {
  const day = prayersNow(date, now);
  if (!day) return null;
  let count = day.over;
  for (let next = PRAYER_ORDER[count]; next && done(next); next = PRAYER_ORDER[count]) count++;
  const last = PRAYER_ORDER[count - 1];
  return last ? { date, last } : { date };
}

/** The last prayer prayed at home when setting out right now; undefined = before Fajr, or not
 * known (then the whole day counts). */
export const suggestStartAfter = (
  date: string,
  now: Date = new Date(),
  done?: (p: PrayerId) => boolean
): PrayerId | undefined => suggestMoment(date, now, done)?.last;

// ─── "are you travelling?" hint (location, only if already permitted) ──────

const HINT_DISMISSED_KEY = 'bustandeen_musafir_hint_dismissed';

/** The qaṣr distance for a school, in km (the lower bound of each range above). */
export const QASR_DISTANCE_KM: Record<MusafirSchool, number> = { majority: 80, hanafi: 77 };

export function distanceKm(a: Place, b: Place): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface TravelHint {
  km: number;
  from: string;
}

export function dismissTravelHint(today: string): void {
  try {
    localStorage.setItem(HINT_DISMISSED_KEY, today);
  } catch {
    /* private mode */
  }
}

/**
 * "You're 140 km from Dhaka — travelling?" Only when Musafir mode is off, the
 * browser ALREADY has location permission (we never trigger a permission
 * prompt for this), and the device is at least the qaṣr distance from the
 * saved prayer-times location. The position is used only for this distance on
 * the device and is never stored or sent anywhere.
 */
export function useTravelHint(today: string, active: boolean): TravelHint | null {
  const [hint, setHint] = useState<TravelHint | null>(null);
  useEffect(() => {
    if (active) {
      setHint(null);
      return;
    }
    if (readKey(HINT_DISMISSED_KEY) === today) return;
    const home = readPlace('bustandeen_location');
    if (!home) return;
    return withAllowedPosition((pos) => {
      const km = distanceKm(home, pos);
      if (km >= QASR_DISTANCE_KM[defaultSchool()]) {
        setHint({ km: Math.round(km), from: home.name ?? '' });
      }
    });
  }, [today, active]);
  return hint;
}

// ─── the place the journey began from (this device only, never synced) ──────

const HOME_PLACE_KEY = 'bustandeen_musafir_home_place';
const HOME_HINT_DISMISSED_KEY = 'bustandeen_musafir_home_hint_dismissed';
/** Closer than this to where the journey began, the person is probably back. */
const BACK_HOME_KM = 15;
/** Prayer times differ by about a minute at this distance. */
const OTHER_PLACE_KM = 20;

interface Place {
  latitude: number;
  longitude: number;
  name?: string;
}

function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readPlace(key: string): Place | null {
  try {
    const p = JSON.parse(readKey(key) ?? 'null') as Place | null;
    return typeof p?.latitude === 'number' && typeof p.longitude === 'number' ? p : null;
  } catch {
    return null;
  }
}

function rememberHomePlace(): void {
  try {
    const raw = localStorage.getItem('bustandeen_location');
    if (raw) localStorage.setItem(HOME_PLACE_KEY, raw);
    else localStorage.removeItem(HOME_PLACE_KEY);
  } catch {
    /* private mode */
  }
}

export const homePlace = (): Place | null => readPlace(HOME_PLACE_KEY);

/** Prayer times follow another place than the one the journey began from. */
export function placeChangedOnJourney(): { home: Place; now: Place } | null {
  const home = homePlace();
  const now = readPlace('bustandeen_location');
  return home && now && distanceKm(home, now) >= OTHER_PLACE_KM ? { home, now } : null;
}

/** Back home: prayer times follow the place the journey began from again. */
export function restoreHomePlace(): void {
  const raw = readKey(HOME_PLACE_KEY);
  if (!raw) return;
  try {
    localStorage.setItem('bustandeen_location', raw);
  } catch {
    /* private mode */
  }
  forgetHomePlace();
}

export function forgetHomePlace(): void {
  try {
    localStorage.removeItem(HOME_PLACE_KEY);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** After a journey the copy is only kept while there is a place to set back. */
function dropUnneededHomePlace(): void {
  if (homePlace() && !placeChangedOnJourney()) forgetHomePlace();
}

export function dismissBackHomeHint(today: string): void {
  try {
    localStorage.setItem(HOME_HINT_DISMISSED_KEY, today);
  } catch {
    /* private mode */
  }
}

/**
 * "Back home?" Only from the second day of a journey, with location permission already given
 * (never asked for here), within BACK_HOME_KM of where it began. The position is used for
 * this distance on the device and is never stored or sent.
 */
export function useBackHomeHint(today: string, state: MusafirState | null): boolean {
  const [back, setBack] = useState(false);
  const startedAt = state?.startedAt;
  useEffect(() => {
    setBack(false);
    if (!startedAt || startedAt >= today || readKey(HOME_HINT_DISMISSED_KEY) === today) return;
    const home = homePlace();
    if (!home) return;
    return withAllowedPosition((pos) => {
      if (distanceKm(home, pos) <= BACK_HOME_KM) setBack(true);
    });
  }, [today, startedAt]);
  return back;
}

/** The device's position, only when the browser already has permission; returns a cancel. */
function withAllowedPosition(use: (pos: Place) => void): () => void {
  let cancelled = false;
  if (navigator.geolocation && navigator.permissions?.query) {
    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (cancelled || status.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!cancelled) use(pos.coords);
          },
          () => {
            /* unavailable: no hint */
          },
          { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 10_000 }
        );
      })
      .catch(() => {
        /* permissions API unsupported: no hint */
      });
  }
  return () => {
    cancelled = true;
  };
}

// ─── rak'ahs ────────────────────────────────────────────────────────────────

export const FARD_RAKAT: Record<PrayerId, number> = {
  fajr: 2,
  dhuhr: 4,
  asr: 4,
  maghrib: 3,
  isha: 4,
};

/** Only the four-rak'ah prayers are shortened; Fajr and Maghrib never change. */
export const QASR_PRAYERS: readonly PrayerId[] = ['dhuhr', 'asr', 'isha'];
export const isQasrPrayer = (p: PrayerId): boolean => QASR_PRAYERS.includes(p);

export function travelRakat(p: PrayerId): number {
  return isQasrPrayer(p) ? 2 : FARD_RAKAT[p];
}

/** The two pairs that may be joined. Fajr is never joined with anything. */
export const JAM_PAIRS: { first: PrayerId; second: PrayerId }[] = [
  { first: 'dhuhr', second: 'asr' },
  { first: 'maghrib', second: 'isha' },
];

export function jamPartner(p: PrayerId): PrayerId | null {
  for (const pair of JAM_PAIRS) {
    if (pair.first === p) return pair.second;
    if (pair.second === p) return pair.first;
  }
  return null;
}

/** Real (time-shifting) jamʿ is the majority view; the Ḥanafī school allows it
 * only at ʿArafah and Muzdalifah during Ḥajj. */
export const jamAllowed = (school: MusafirSchool): boolean => school === 'majority';

// ─── madhab thresholds ──────────────────────────────────────────────────────

export interface SchoolMeta {
  id: MusafirSchool;
  label: string;
  labelBn: string;
  who: string;
  whoBn: string;
  /** An intention to stay this many days or more makes you a resident. */
  residentAfterDays: number;
  distance: string;
  distanceBn: string;
  stay: string;
  stayBn: string;
  jam: string;
  jamBn: string;
}

export const SCHOOLS: SchoolMeta[] = [
  {
    id: 'majority',
    label: 'Shāfiʿī · Mālikī · Ḥanbalī',
    labelBn: 'শাফিঈ · মালিকী · হাম্বলী',
    who: 'The majority of scholars',
    whoBn: 'অধিকাংশ আলেম',
    residentAfterDays: 4,
    distance: 'About 80–89 km (4 burud, 48 Hāshimī miles)',
    distanceBn: 'প্রায় ৮০–৮৯ কিমি (৪ বারীদ, ৪৮ হাশিমী মাইল)',
    stay: 'Intend to stay 4 days or more (not counting the days of arriving and leaving) and you pray in full from arrival.',
    stayBn: 'গন্তব্যে ৪ দিন বা বেশি থাকার নিয়ত করলে (আসা-যাওয়ার দিন বাদে) পৌঁছানো থেকেই পূর্ণ নামাজ।',
    jam: 'Allowed: Ẓuhr with ʿAṣr and Maghrib with ʿIshāʾ, in either prayer’s time.',
    jamBn: 'জায়েয: যুহর-আসর ও মাগরিব-এশা, যেকোনো একটির ওয়াক্তে।',
  },
  {
    id: 'hanafi',
    label: 'Ḥanafī',
    labelBn: 'হানাফী',
    who: 'Common in South Asia, Turkey, Central Asia',
    whoBn: 'দক্ষিণ এশিয়া, তুরস্ক, মধ্য এশিয়ায় প্রচলিত',
    residentAfterDays: 15,
    distance: 'About 77–78 km (three days’ walk, 48 miles)',
    distanceBn: 'প্রায় ৭৭–৭৮ কিমি (তিন দিনের পথ, ৪৮ মাইল)',
    stay: 'Intend to stay 15 days or more at one place and you pray in full. Less than that, keep shortening.',
    stayBn: 'এক জায়গায় ১৫ দিন বা বেশি থাকার নিয়ত করলে পূর্ণ নামাজ। এর কম হলে কসর চলবে।',
    jam: 'Each prayer in its own time. Only a “formal” joining is allowed: Ẓuhr at the very end of its time, ʿAṣr at the very start of its own.',
    jamBn: 'প্রত্যেক নামাজ নিজ ওয়াক্তে। শুধু “বাহ্যিক জমা”: যুহর তার শেষ ওয়াক্তে, আসর তার প্রথম ওয়াক্তে।',
  },
];

export const schoolMeta = (s: MusafirSchool): SchoolMeta =>
  SCHOOLS.find((m) => m.id === s) ?? SCHOOLS[0]!;

/** Planned stay long enough that the traveller becomes a resident on arrival. */
export function staysAsResident(state: MusafirState): boolean {
  return (state.plannedStay ?? 0) >= schoolMeta(state.school).residentAfterDays;
}

// ─── evidence ───────────────────────────────────────────────────────────────

export interface MusafirRef {
  text: string;
  textBn: string;
  source: string;
  url: string;
  grade: string;
}

export const REF_SADAQAH: MusafirRef = {
  text: 'It is a charity which Allah has given you, so accept His charity.',
  textBn: 'এটি আল্লাহর দেওয়া একটি সদকা, তোমরা তাঁর সদকা গ্রহণ করো।',
  source: 'Ṣaḥīḥ Muslim 686a',
  url: 'https://sunnah.com/muslim:686a',
  grade: 'Ṣaḥīḥ',
};

export const REF_REWARD_FLOWS: MusafirRef = {
  text: 'When a servant falls ill or travels, the like of what he used to do while resident and healthy is written for him.',
  textBn:
    'বান্দা যখন অসুস্থ হয় বা সফর করে, তখন সে সুস্থ ও মুকীম অবস্থায় যে আমল করত, তার সমপরিমাণ সওয়াব তার জন্য লেখা হয়।',
  source: 'Ṣaḥīḥ al-Bukhārī 2996',
  url: 'https://sunnah.com/bukhari:2996',
  grade: 'Ṣaḥīḥ',
};

export const REF_DUA_ANSWERED: MusafirRef = {
  text: 'Three supplications are answered, there is no doubt about them: the supplication of the oppressed, the supplication of the traveller, and the supplication of a father for his child.',
  textBn: 'তিনটি দোয়া নিঃসন্দেহে কবুল হয়: মাযলুমের দোয়া, মুসাফিরের দোয়া এবং সন্তানের জন্য পিতার দোয়া।',
  source: 'Sunan Ibn Mājah 3862',
  url: 'https://sunnah.com/ibnmajah:3862',
  grade: 'Ḥasan (al-Albānī, Darussalam)',
};

export const REF_HASTEN_HOME: MusafirRef = {
  text: 'Travel is a piece of torment: it keeps you from your food, drink and sleep. So when one of you has finished his business, let him hurry back to his family.',
  textBn:
    'সফর আযাবের একটি অংশ: তা তোমাদের খাবার, পানীয় ও ঘুম থেকে বিরত রাখে। তাই কাজ শেষ হলে দ্রুত পরিবারের কাছে ফিরে যাও।',
  source: 'Ṣaḥīḥ al-Bukhārī 1804',
  url: 'https://sunnah.com/bukhari:1804',
  grade: 'Ṣaḥīḥ',
};

export const REF_RETURN_MASJID: MusafirRef = {
  text: 'Whenever the Prophet ﷺ returned from a journey, he would first go to the mosque and pray two rak’ahs in it before sitting down.',
  textBn: 'নবী ﷺ সফর থেকে ফিরে প্রথমে মসজিদে যেতেন এবং বসার আগে দুই রাকাত নামায পড়তেন।',
  source: 'Ṣaḥīḥ al-Bukhārī 3088',
  url: 'https://sunnah.com/bukhari:3088',
  grade: 'Ṣaḥīḥ',
};

/** Making up a missed prayer: the general rule every school builds on. */
export const REF_KAZA_WHEN_REMEMBERED: MusafirRef = {
  text: 'Whoever forgets a prayer should pray it when he remembers it. There is no expiation for it except that. (“Establish prayer for My remembrance.”)',
  textBn:
    'যে নামায ভুলে যায়, মনে পড়লেই সে যেন তা পড়ে নেয়। এ ছাড়া এর কোনো কাফফারা নেই। (“আমার স্মরণের জন্য নামায কায়েম করো।”)',
  source: 'Ṣaḥīḥ al-Bukhārī 597',
  url: 'https://sunnah.com/bukhari:597',
  grade: 'Ṣaḥīḥ',
};

export const REF_KAZA_MUSLIM: MusafirRef = {
  text: 'Whoever forgets a prayer or sleeps through it, its expiation is to pray it when he remembers it.',
  textBn: 'যে নামায ভুলে যায় বা ঘুমিয়ে থাকে, তার কাফফারা হলো মনে পড়লে তা পড়ে নেওয়া।',
  source: 'Ṣaḥīḥ Muslim 684c',
  url: 'https://sunnah.com/muslim:684c',
  grade: 'Ṣaḥīḥ',
};

/** The make-up mirrors the prayer as it was due: on a journey, the Fajr missed
 * in sleep was prayed as on every day. */
export const REF_KAZA_AS_EVERY_DAY: MusafirRef = {
  text: 'On a journey the caravan slept through Fajr. When they woke, Bilāl called the adhān; the Prophet ﷺ prayed two rak’ahs, then prayed Fajr, doing just as he did every day.',
  textBn:
    'এক সফরে কাফেলা ফজরে ঘুমিয়ে ছিল। জেগে উঠলে বিলাল আযান দিলেন; নবী ﷺ দুই রাকাত পড়লেন, তারপর ফজর পড়লেন, ঠিক প্রতিদিনের মতো।',
  source: 'Ṣaḥīḥ Muslim 681',
  url: 'https://sunnah.com/muslim:681',
  grade: 'Ṣaḥīḥ',
};

export const REF_ESTABLISH_FOR_REMEMBRANCE: MusafirRef = {
  text: '“…and establish prayer for My remembrance.”',
  textBn: '“…এবং আমার স্মরণের জন্য নামায কায়েম করো।”',
  source: 'Quran 20:14',
  url: 'https://quran.com/20/14',
  grade: 'Quran',
};

// ─── rukhṣah cards (the concessions of the journey) ────────────────────────

export interface MusafirRuling {
  id: string;
  emoji: string;
  title: string;
  titleBn: string;
  /** One line under the title. */
  summary: string;
  summaryBn: string;
  /** Plain-language detail shown when the card opens. */
  points: { en: string; bn: string }[];
  refs: MusafirRef[];
}

export const MUSAFIR_RULINGS: MusafirRuling[] = [
  {
    id: 'qasr',
    emoji: '✂️',
    title: 'Qaṣr: shorten the four-rak’ah prayers',
    titleBn: 'কসর: চার রাকাতের নামাজ দুই রাকাত',
    summary: 'Ẓuhr, ʿAṣr and ʿIshāʾ become 2 rak’ahs. Fajr stays 2, Maghrib stays 3.',
    summaryBn: 'যুহর, আসর ও এশা দুই রাকাত। ফজর দুই আর মাগরিব তিন রাকাতই থাকে।',
    points: [
      {
        en: 'Allah Himself allowed it in the Quran, and Ibn ʿUmar said the Prophet ﷺ, Abū Bakr and ʿUmar did not pray more than two on a journey.',
        bn: 'আল্লাহ কুরআনে এর অনুমতি দিয়েছেন, আর ইবনে উমর (রা.) বলেছেন, নবী ﷺ, আবু বকর ও উমর (রা.) সফরে দুই রাকাতের বেশি পড়েননি।',
      },
      {
        en: 'The Ḥanafī school holds qaṣr is wājib (praying four knowingly is a fault); the other schools call it a strongly recommended sunnah. Either way: pray two.',
        bn: 'হানাফী মাযহাবে কসর ওয়াজিব (জেনেশুনে চার পড়া ত্রুটি); অন্য মাযহাবে তা সুন্নাতে মুআক্কাদা। যেভাবেই হোক: দুই রাকাত পড়ুন।',
      },
    ],
    refs: [
      {
        text: '“When you travel through the land, there is no blame on you for shortening the prayer…”',
        textBn: '“যখন তোমরা যমীনে সফর করো, তখন নামায সংক্ষিপ্ত করায় তোমাদের কোনো দোষ নেই…”',
        source: 'Quran 4:101',
        url: 'https://quran.com/4/101',
        grade: 'Quran',
      },
      {
        text: 'Prayer was first made two rak’ahs. The travel prayer was kept that way, and the prayer at home was increased.',
        textBn:
          'নামায প্রথমে দুই রাকাত করে ফরয হয়েছিল। সফরের নামায সেভাবেই রাখা হয়েছে, আর মুকীমের নামায বাড়ানো হয়েছে।',
        source: 'Ṣaḥīḥ al-Bukhārī 350',
        url: 'https://sunnah.com/bukhari:350',
        grade: 'Ṣaḥīḥ',
      },
      REF_SADAQAH,
      {
        text: 'Ibn ʿUmar: I accompanied the Messenger of Allah ﷺ on journeys and he did not add to two rak’ahs until Allah took him; then Abū Bakr, then ʿUmar, likewise.',
        textBn:
          'ইবনে উমর (রা.): আমি সফরে রাসূলুল্লাহ ﷺ-এর সাথে ছিলাম, তিনি ইন্তেকাল পর্যন্ত দুই রাকাতের বেশি পড়েননি; আবু বকর ও উমরও একই রকম।',
        source: 'Ṣaḥīḥ Muslim 689a',
        url: 'https://sunnah.com/muslim:689a',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'when',
    emoji: '🛣️',
    title: 'When does it start and end?',
    titleBn: 'কখন শুরু, কখন শেষ?',
    summary: 'Start once you leave your town’s built-up area; stop when you are back inside it.',
    summaryBn: 'নিজ শহর/এলাকার বসতি পার হলেই শুরু; ফিরে বসতির ভেতরে ঢুকলেই শেষ।',
    points: [
      {
        en: 'Not at home while packing: the Prophet ﷺ prayed Ẓuhr as four in Madinah and ʿAṣr as two at Dhul-Ḥulayfah, once he had left the city.',
        bn: 'ঘরে গোছগাছের সময় নয়: নবী ﷺ মদীনায় যুহর চার রাকাত আর শহর ছেড়ে যুল-হুলাইফায় আসর দুই রাকাত পড়েছেন।',
      },
      {
        en: 'The journey has to be long enough: roughly 77–89 km one way depending on the madhab (see the table below). A trip across town is not safar.',
        bn: 'সফর যথেষ্ট দীর্ঘ হতে হবে: মাযহাবভেদে একদিকে প্রায় ৭৭–৮৯ কিমি (নিচের টেবিল দেখুন)। শহরের ভেতরের যাতায়াত সফর নয়।',
      },
    ],
    refs: [
      {
        text: 'Anas: I prayed Ẓuhr with the Prophet ﷺ in Madinah as four, and ʿAṣr at Dhul-Ḥulayfah as two.',
        textBn:
          'আনাস (রা.): আমি মদীনায় নবী ﷺ-এর সাথে যুহর চার রাকাত এবং যুল-হুলাইফায় আসর দুই রাকাত পড়েছি।',
        source: 'Ṣaḥīḥ al-Bukhārī 1089',
        url: 'https://sunnah.com/bukhari:1089',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'stay',
    emoji: '🏨',
    title: 'Staying somewhere: how long are you still a musafir?',
    titleBn: 'কোথাও অবস্থান: কতদিন মুসাফির থাকবেন?',
    summary:
      'Depends on your intention to stay: 4+ days (majority) or 15+ days (Ḥanafī) makes you a resident.',
    summaryBn: 'অবস্থানের নিয়তের উপর নির্ভর করে: ৪+ দিন (অধিকাংশ) বা ১৫+ দিন (হানাফী) হলে মুকীম।',
    points: [
      {
        en: 'If you never fix a date (“I’ll leave as soon as the work is done”), you stay a traveller however long it takes: the Prophet ﷺ shortened for 19 days in Makkah and 20 days at Tabūk.',
        bn: 'যদি ফেরার দিন ঠিক না থাকে (“কাজ শেষ হলেই ফিরব”), যতদিনই লাগুক মুসাফির থাকবেন: নবী ﷺ মক্কায় ১৯ দিন ও তাবুকে ২০ দিন কসর করেছেন।',
      },
      {
        en: 'Set your planned stay on the journey card. If it makes you a resident in your madhab, tap “I’ve arrived” when you get there: the app then shows full prayers until you set out again.',
        bn: 'সফর কার্ডে কত দিন থাকবেন তা দিন। আপনার মাযহাবে এতে মুকীম হলে, পৌঁছে “পৌঁছে গেছি” চাপুন: আবার রওনা হওয়া পর্যন্ত অ্যাপ পূর্ণ নামাজ দেখাবে।',
      },
    ],
    refs: [
      {
        text: 'Ibn ʿAbbās: The Prophet ﷺ stayed nineteen days, shortening the prayer.',
        textBn: 'ইবনে আব্বাস (রা.): নবী ﷺ উনিশ দিন অবস্থান করেছেন এবং নামায কসর করেছেন।',
        source: 'Ṣaḥīḥ al-Bukhārī 1080',
        url: 'https://sunnah.com/bukhari:1080',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Anas: We travelled with the Prophet ﷺ from Madinah to Makkah and prayed two rak’ahs until we returned. We stayed in Makkah ten days.',
        textBn:
          'আনাস (রা.): আমরা নবী ﷺ-এর সাথে মদীনা থেকে মক্কা গিয়েছি এবং ফেরা পর্যন্ত দুই রাকাত পড়েছি। মক্কায় দশ দিন ছিলাম।',
        source: 'Ṣaḥīḥ al-Bukhārī 1081',
        url: 'https://sunnah.com/bukhari:1081',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Jābir: The Messenger of Allah ﷺ stayed at Tabūk for twenty days, shortening the prayer.',
        textBn: 'জাবির (রা.): রাসূলুল্লাহ ﷺ তাবুকে বিশ দিন অবস্থান করে নামায কসর করেছেন।',
        source: 'Sunan Abī Dāwūd 1235',
        url: 'https://sunnah.com/abudawud:1235',
        grade: 'Ṣaḥīḥ (al-Albānī)',
      },
    ],
  },
  {
    id: 'jam',
    emoji: '🔗',
    title: 'Jamʿ: joining two prayers',
    titleBn: 'জমা: দুই নামাজ একসাথে',
    summary:
      'Ẓuhr with ʿAṣr, Maghrib with ʿIshāʾ, in the earlier time (taqdīm) or the later (taʾkhīr).',
    summaryBn: 'যুহর-আসর, মাগরিব-এশা; আগের ওয়াক্তে (তাকদীম) বা পরের ওয়াক্তে (তা’খীর)।',
    points: [
      {
        en: 'Majority: allowed for a traveller, especially while on the move. Pray the first, then the second straight after; Fajr is never joined.',
        bn: 'অধিকাংশ মত: মুসাফিরের জন্য জায়েয, বিশেষত চলন্ত অবস্থায়। প্রথমটি পড়ে সাথে সাথে দ্বিতীয়টি; ফজর কখনো জমা হয় না।',
      },
      {
        en: 'Ḥanafī: every prayer in its own time, except at ʿArafah and Muzdalifah; the “formal” joining (end of one time, start of the next) keeps the spirit of ease.',
        bn: 'হানাফী: আরাফা ও মুযদালিফা ছাড়া প্রত্যেক নামাজ নিজ ওয়াক্তে; “বাহ্যিক জমা” (এক ওয়াক্তের শেষে, পরেরটির শুরুতে) সহজতা রক্ষা করে।',
      },
      {
        en: 'In the prayer tracker (Musafir mode, majority view): during Ẓuhr or Maghrib time a “Ẓuhr + ʿAṣr” / “Maghrib + ʿIshāʾ” button logs both together; during ʿAṣr or ʿIshāʾ time the same button appears if the earlier prayer is still unprayed.',
        bn: 'নামাজ ট্র্যাকারে (মুসাফির মোড, অধিকাংশ মত): যুহর বা মাগরিবের ওয়াক্তে “যুহর + আসর” / “মাগরিব + এশা” বোতামে দুটো একসাথে লেখা যায়; আসর বা এশার ওয়াক্তে আগের নামাজ বাকি থাকলেও একই বোতাম আসে।',
      },
    ],
    refs: [
      {
        text: 'Anas: When the Prophet ﷺ set out before the sun declined, he delayed Ẓuhr to the time of ʿAṣr, then stopped and joined them.',
        textBn:
          'আনাস (রা.): নবী ﷺ সূর্য ঢলার আগে রওনা হলে যুহরকে আসরের ওয়াক্ত পর্যন্ত বিলম্ব করতেন, তারপর নেমে দুটো একসাথে পড়তেন।',
        source: 'Ṣaḥīḥ al-Bukhārī 1111',
        url: 'https://sunnah.com/bukhari:1111',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Muʿādh (Tabūk): If he set out after the sun had declined, he brought ʿAṣr forward to Ẓuhr and prayed Ẓuhr and ʿAṣr together, then travelled. If he set out after Maghrib, he brought ʿIshāʾ forward and prayed it with Maghrib.',
        textBn:
          'মুআয (রা., তাবুক): সূর্য ঢলার পরে রওনা হলে তিনি আসরকে যুহরের সময়ে এগিয়ে এনে যুহর ও আসর একসাথে পড়তেন, তারপর রওনা হতেন। মাগরিবের পরে রওনা হলে এশাকে এগিয়ে এনে মাগরিবের সাথে পড়তেন।',
        source: 'Jāmiʿ al-Tirmidhī 553',
        url: 'https://sunnah.com/tirmidhi:553',
        grade: 'Ṣaḥīḥ (al-Albānī); at-Tirmidhī: ḥasan gharīb',
      },
      {
        text: 'Muʿādh: On the Tabūk expedition the Prophet ﷺ joined Ẓuhr with ʿAṣr and Maghrib with ʿIshāʾ; he wanted his Ummah not to be put in hardship.',
        textBn:
          'মুআয (রা.): তাবুক অভিযানে নবী ﷺ যুহর-আসর ও মাগরিব-এশা একসাথে পড়েছেন; তিনি চেয়েছেন উম্মাহ যেন কষ্টে না পড়ে।',
        source: 'Ṣaḥīḥ Muslim 706b',
        url: 'https://sunnah.com/muslim:706b',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'sunnah',
    emoji: '🌙',
    title: 'Sunnah prayers: lighten, but keep two',
    titleBn: 'সুন্নাত নামাজ: হালকা করুন, তবে দুটি রাখুন',
    summary: 'The rawātib may be left on a journey. Keep Fajr’s two sunnah and Witr.',
    summaryBn: 'সফরে সুন্নাতে রাতিবা ছাড়া যায়। ফজরের দুই রাকাত সুন্নাত ও বিতর রাখুন।',
    points: [
      {
        en: 'Ibn ʿUmar did not pray the regular sunnah on journeys: “If I were to pray them, I would have completed the fard.”',
        bn: 'ইবনে উমর (রা.) সফরে নিয়মিত সুন্নাত পড়তেন না: “যদি পড়তামই, তবে ফরযই পূর্ণ করতাম।”',
      },
      {
        en: 'But the two before Fajr were never dropped, not even the morning the caravan overslept, and the Prophet ﷺ prayed Witr on his mount.',
        bn: 'কিন্তু ফজরের আগের দুই রাকাত কখনো ছাড়েননি, এমনকি কাফেলা ঘুমিয়ে পড়ার সকালেও নয়; আর নবী ﷺ বাহনের উপর বিতর পড়েছেন।',
      },
      {
        en: 'Voluntary prayer (Tahajjud, Ḍuḥā, any nafl) is still open, and can even be prayed seated on a bus, train or plane, facing the way you travel.',
        bn: 'নফল (তাহাজ্জুদ, দুহা ইত্যাদি) খোলা আছে, এমনকি বাস, ট্রেন বা বিমানে বসে যাত্রার দিকে মুখ করেও পড়া যায়।',
      },
    ],
    refs: [
      {
        text: 'Ibn ʿUmar saw people praying sunnah after the shortened Ẓuhr and said: “If I were to pray them, I would have completed my prayer.”',
        textBn:
          'ইবনে উমর (রা.) কসরের পর লোকদের সুন্নাত পড়তে দেখে বললেন: “যদি পড়তামই, তবে (ফরয) নামাযই পূর্ণ করতাম।”',
        source: 'Ṣaḥīḥ Muslim 689a',
        url: 'https://sunnah.com/muslim:689a',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'The caravan overslept on a journey; Bilāl called the adhān, the Prophet ﷺ prayed two rak’ahs, then prayed Fajr as on every day.',
        textBn:
          'সফরে কাফেলা ঘুমিয়ে পড়েছিল; বিলাল আযান দিলেন, নবী ﷺ দুই রাকাত পড়লেন, তারপর প্রতিদিনের মতো ফজর পড়লেন।',
        source: 'Ṣaḥīḥ Muslim 681',
        url: 'https://sunnah.com/muslim:681',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'The Prophet ﷺ prayed voluntary prayers on his mount facing wherever it went, by gestures, but not the obligatory prayers; and he prayed Witr on his mount.',
        textBn:
          'নবী ﷺ বাহনের উপর যেদিকে তা যেত সেদিকে মুখ করে ইশারায় নফল পড়তেন, ফরয নয়; আর বাহনের উপর বিতর পড়তেন।',
        source: 'Ṣaḥīḥ al-Bukhārī 1000',
        url: 'https://sunnah.com/bukhari:1000',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'fard_vehicle',
    emoji: '🚆',
    title: 'Fard prayer in a vehicle',
    titleBn: 'যানবাহনে ফরয নামাজ',
    summary:
      'Pray fard facing the qiblah, standing if you can. Plan stops, or join prayers to catch a window.',
    summaryBn: 'ফরয কিবলামুখী হয়ে, সম্ভব হলে দাঁড়িয়ে। বিরতির পরিকল্পনা করুন, বা জমা করে ওয়াক্ত ধরুন।',
    points: [
      {
        en: 'The Prophet ﷺ dismounted and faced the qiblah for the obligatory prayers. On a train or plane where you can stand and turn to the qiblah, do so; if you truly cannot, pray as best you can rather than let the time pass.',
        bn: 'নবী ﷺ ফরয নামাজের জন্য নেমে কিবলামুখী হতেন। ট্রেন বা বিমানে দাঁড়িয়ে কিবলামুখী হওয়া গেলে তাই করুন; একান্ত সম্ভব না হলে ওয়াক্ত চলে যেতে না দিয়ে সাধ্যমতো পড়ুন।',
      },
    ],
    refs: [
      {
        text: 'The Prophet ﷺ prayed voluntary prayers on his mount facing east; when he wanted the obligatory prayer, he dismounted and faced the qiblah.',
        textBn: 'নবী ﷺ বাহনের উপর পূর্বমুখী হয়ে নফল পড়তেন; ফরয পড়তে চাইলে নেমে কিবলামুখী হতেন।',
        source: 'Ṣaḥīḥ al-Bukhārī 1099',
        url: 'https://sunnah.com/bukhari:1099',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: '“So fear Allah as much as you are able.”',
        textBn: '“অতএব তোমরা যথাসাধ্য আল্লাহকে ভয় করো।”',
        source: 'Quran 64:16',
        url: 'https://quran.com/64/16',
        grade: 'Quran',
      },
    ],
  },
  {
    id: 'imam',
    emoji: '🕌',
    title: 'Behind a local (resident) imam',
    titleBn: 'মুকীম ইমামের পেছনে',
    summary:
      'Follow the imam and pray all four. Shorten only when you pray alone or lead other travellers.',
    summaryBn: 'ইমামের অনুসরণে চার রাকাতই পড়ুন। একা পড়লে বা মুসাফিরদের ইমাম হলে কসর।',
    points: [
      {
        en: 'A traveller who leads residents prays two and the residents stand up to complete their own four.',
        bn: 'মুসাফির ইমাম হলে দুই রাকাত পড়বেন, আর মুকীম মুক্তাদিরা উঠে নিজেদের চার রাকাত পূর্ণ করবেন।',
      },
    ],
    refs: [
      {
        text: 'Mūsā ibn Salamah asked Ibn ʿAbbās how to pray in Makkah when not praying with the imam. He said: “Two rak’ahs, the Sunnah of Abul-Qāsim ﷺ.” (In Musnad Aḥmad he adds: praying four behind the imam and two alone is that same Sunnah.)',
        textBn:
          'মূসা ইবনে সালামাহ ইবনে আব্বাসকে জিজ্ঞেস করলেন, ইমামের সাথে না পড়লে মক্কায় কিভাবে পড়বেন। তিনি বললেন: “দুই রাকাত, আবুল কাসিম ﷺ-এর সুন্নাত।” (মুসনাদ আহমাদে: ইমামের পেছনে চার আর একা দুই, এটিই সেই সুন্নাত।)',
        source: 'Ṣaḥīḥ Muslim 688',
        url: 'https://sunnah.com/muslim:688',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'jumuah',
    emoji: '📿',
    title: 'Friday on the road',
    titleBn: 'সফরে জুমুআর দিন',
    summary:
      'Jumuʿah is not obligatory on a traveller: pray Ẓuhr (2). If you can join a Jumuʿah, it counts.',
    summaryBn: 'মুসাফিরের উপর জুমুআ ফরয নয়: যুহর (২) পড়ুন। জুমুআয় শরীক হতে পারলে তা যথেষ্ট।',
    points: [
      {
        en: 'At ʿArafah, on a Friday, the Prophet ﷺ prayed Ẓuhr and then ʿAṣr, not a Jumuʿah. The tracker labels your Friday prayer “Ẓuhr” while Musafir mode is on, and you pick where you prayed it.',
        bn: 'আরাফায়, এক শুক্রবারে, নবী ﷺ জুমুআ নয়, যুহর তারপর আসর পড়েছেন। মুসাফির মোডে ট্র্যাকার শুক্রবারের নামাজকে “যুহর” দেখায় এবং কোথায় পড়েছেন তা আপনি বেছে নেন।',
      },
    ],
    refs: [
      {
        text: 'Jābir (the Farewell Ḥajj, at ʿArafah): Bilāl called the adhān and iqāmah and he led Ẓuhr, then the iqāmah and he led ʿAṣr, praying nothing between them.',
        textBn:
          'জাবির (বিদায় হজ্জ, আরাফায়): বিলাল আযান ও ইকামত দিলেন, তিনি যুহর পড়ালেন, তারপর ইকামত দিয়ে আসর পড়ালেন, মাঝে কিছু পড়েননি।',
        // That the day was a Friday: ʿUmar in Ṣaḥīḥ al-Bukhārī 45.
        source: 'Ṣaḥīḥ Muslim 1218a; Ṣaḥīḥ al-Bukhārī 45 (the day was a Friday)',
        url: 'https://sunnah.com/muslim:1218a',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'kaza',
    emoji: '⏳',
    title: 'Missed a prayer on the journey?',
    titleBn: 'সফরে নামাজ ছুটে গেছে?',
    summary:
      'Make it up as a travel prayer: 2 rak’ahs while travelling. Back home, the schools differ.',
    summaryBn: 'সফরের নামাজ হিসেবেই কাযা করুন: সফরে থাকলে দুই রাকাত। বাড়িতে ফিরলে মাযহাবে মতভেদ আছে।',
    points: [
      {
        en: 'No hadith names this exact case. Scholars reason from the rule that a missed prayer is made up when remembered, as it was owed (on a journey, Fajr missed in sleep was prayed “just as he did every day”).',
        bn: 'এই নির্দিষ্ট অবস্থা নিয়ে সরাসরি কোনো হাদীস নেই। আলেমগণ মূলনীতি থেকে সিদ্ধান্ত নেন: ছুটে যাওয়া নামাজ মনে পড়লে যেভাবে ফরয ছিল সেভাবে কাযা করা হয় (সফরে ঘুমে ছুটে যাওয়া ফজর “ঠিক প্রতিদিনের মতো” পড়া হয়েছিল)।',
      },
      {
        en: 'Made up while still travelling: 2 rak’ahs, by agreement.',
        bn: 'সফর চলাকালীন কাযা করলে: সর্বসম্মতভাবে দুই রাকাত।',
      },
      {
        en: 'Made up at home: 2 rak’ahs in the Ḥanafī and Mālikī schools (and the old Shāfiʿī view), since the make-up follows what was owed; 4 in the later Shāfiʿī and the Ḥanbalī view, since shortening belongs to the journey. Pick yours in the travel-kaza card on the prayer tracker.',
        bn: 'বাড়িতে কাযা করলে: হানাফী ও মালিকী মাযহাবে (এবং শাফিঈর পুরনো মতে) দুই রাকাত, কারণ কাযা যা ফরয ছিল তা-ই অনুসরণ করে; শাফিঈর পরবর্তী মত ও হাম্বলী মাযহাবে চার রাকাত, কারণ কসর সফরের সাথে সম্পৃক্ত। নামাজ ট্র্যাকারের সফরের কাযা কার্ডে আপনার মত বেছে নিন।',
      },
      {
        en: 'A prayer missed at home and made up on a journey is prayed in full (4).',
        bn: 'বাড়িতে ছুটে যাওয়া নামাজ সফরে কাযা করলে পূর্ণ (চার রাকাত) পড়তে হবে।',
      },
    ],
    refs: [
      REF_KAZA_WHEN_REMEMBERED,
      REF_KAZA_MUSLIM,
      REF_KAZA_AS_EVERY_DAY,
      REF_ESTABLISH_FOR_REMEMBRANCE,
    ],
  },
  {
    id: 'fasting',
    emoji: '🍽️',
    title: 'Fasting on a journey',
    titleBn: 'সফরে রোজা',
    summary:
      'You may fast or break it, and make up the missed days later. If it is hard, breaking it is better.',
    summaryBn: 'রোজা রাখতে বা ভাঙতে পারেন, পরে কাযা করবেন। কষ্ট হলে না রাখাই উত্তম।',
    points: [
      {
        en: 'Log a Ramadan day you did not fast on the Fasting page and add it to your qaḍāʾ counter, so nothing is forgotten after the trip.',
        bn: 'রমজানের যে দিন রোজা রাখেননি, রোজা পাতায় লিখে কাযা কাউন্টারে যোগ করুন, যেন সফরের পরে কিছু ভুলে না যান।',
      },
    ],
    refs: [
      {
        text: '“…and whoever is ill or on a journey, then an equal number of other days. Allah intends ease for you, not hardship.”',
        textBn:
          '“…আর যে অসুস্থ বা সফরে থাকে, সে অন্য দিনে সমান সংখ্যা পূরণ করবে। আল্লাহ তোমাদের জন্য সহজ চান, কঠিন চান না।”',
        source: 'Quran 2:185',
        url: 'https://quran.com/2/185',
        grade: 'Quran',
      },
      {
        text: 'Ḥamzah al-Aslamī asked about fasting while travelling. The Prophet ﷺ said: “Fast if you wish, and break your fast if you wish.”',
        textBn:
          'হামযা আল-আসলামী সফরে রোজা সম্পর্কে জিজ্ঞেস করলে নবী ﷺ বললেন: “চাইলে রোজা রাখো, চাইলে ভাঙো।”',
        source: 'Ṣaḥīḥ al-Bukhārī 1943',
        url: 'https://sunnah.com/bukhari:1943',
        grade: 'Ṣaḥīḥ',
      },
      {
        text: 'Seeing a man shaded from the heat because he was fasting, the Prophet ﷺ said: “It is not righteousness to fast on a journey.”',
        textBn: 'রোজার কারণে গরমে কাতর এক লোককে দেখে নবী ﷺ বললেন: “সফরে রোজা রাখা নেকির কাজ নয়।”',
        source: 'Ṣaḥīḥ al-Bukhārī 1946',
        url: 'https://sunnah.com/bukhari:1946',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'khuff',
    emoji: '🧦',
    title: 'Wiping over socks: 3 days',
    titleBn: 'মোজার উপর মাসেহ: ৩ দিন',
    summary:
      'Put them on with wuḍūʾ, then wipe over them for up to 3 days and nights (1 day at home).',
    summaryBn: 'উযু অবস্থায় পরুন, তারপর ৩ দিন ৩ রাত পর্যন্ত মাসেহ করুন (মুকীম হলে ১ দিন)।',
    points: [
      {
        en: 'The period starts from the first wiping after breaking the wuḍūʾ (most scholars). Ghusl still requires taking them off. Which socks qualify differs by madhab: leather khuffs by agreement; thick socks per many scholars.',
        bn: 'উযু ভাঙার পর প্রথম মাসেহ থেকে সময় গণনা (অধিকাংশের মতে)। গোসলের জন্য খুলতে হবে। কোন মোজায় মাসেহ চলে তা মাযহাবভেদে ভিন্ন: চামড়ার মোজায় সর্বসম্মত; মোটা মোজায় অনেক আলেমের মতে।',
      },
    ],
    refs: [
      {
        text: 'ʿAlī: The Messenger of Allah ﷺ set three days and nights for the traveller, and a day and a night for the resident.',
        textBn:
          'আলী (রা.): রাসূলুল্লাহ ﷺ মুসাফিরের জন্য তিন দিন তিন রাত এবং মুকীমের জন্য এক দিন এক রাত নির্ধারণ করেছেন।',
        source: 'Ṣaḥīḥ Muslim 276a',
        url: 'https://sunnah.com/muslim:276a',
        grade: 'Ṣaḥīḥ',
      },
    ],
  },
  {
    id: 'tayammum',
    emoji: '🏜️',
    title: 'No water? Tayammum',
    titleBn: 'পানি নেই? তায়াম্মুম',
    summary: 'If you cannot find or use water, strike clean earth and wipe your face and hands.',
    summaryBn: 'পানি না পেলে বা ব্যবহার করতে না পারলে পবিত্র মাটিতে হাত মেরে মুখ ও হাত মাসেহ করুন।',
    points: [
      {
        en: 'Do not skip the prayer because the washroom on the bus is unusable: tayammum is the Quran’s own answer for the traveller.',
        bn: 'বাসের ওয়াশরুম ব্যবহারযোগ্য নয় বলে নামাজ ছাড়বেন না: তায়াম্মুমই মুসাফিরের জন্য কুরআনের সমাধান।',
      },
    ],
    refs: [
      {
        text: '“…and if you are ill or on a journey… and find no water, then seek clean earth and wipe over your faces and hands with it.”',
        textBn:
          '“…আর যদি তোমরা অসুস্থ হও বা সফরে থাকো… এবং পানি না পাও, তবে পবিত্র মাটি দিয়ে তায়াম্মুম করো, তা দিয়ে মুখ ও হাত মাসেহ করো।”',
        source: 'Quran 5:6',
        url: 'https://quran.com/5/6',
        grade: 'Quran',
      },
    ],
  },
];

// ─── du'as of the journey ───────────────────────────────────────────────────

export interface MusafirDua {
  id: string;
  emoji: string;
  when: string;
  whenBn: string;
  arabic: string;
  translit: string;
  meaning: string;
  meaningBn: string;
  source: string;
  url: string;
  grade: string;
  /** Said on the way home rather than on the way out. */
  returning?: boolean;
}

export const MUSAFIR_DUAS: MusafirDua[] = [
  {
    id: 'leaving_home',
    emoji: '🚪',
    when: 'Stepping out of the house',
    whenBn: 'ঘর থেকে বের হওয়ার সময়',
    arabic: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    translit: 'Bismillāh, tawakkaltu ʿalallāh, lā ḥawla wa lā quwwata illā billāh',
    meaning:
      'In the name of Allah, I rely on Allah; there is no might and no power except by Allah. (It is said to him: you are guided, defended and protected.)',
    meaningBn:
      'আল্লাহর নামে, আল্লাহর উপর ভরসা করলাম; আল্লাহ ছাড়া কোনো শক্তি ও ক্ষমতা নেই। (তাকে বলা হয়: তুমি হিদায়াত পেলে, রক্ষা পেলে, নিরাপদ হলে।)',
    source: 'Sunan Abī Dāwūd 5095',
    url: 'https://sunnah.com/abudawud:5095',
    grade: 'Ṣaḥīḥ (al-Albānī)',
  },
  {
    id: 'farewell',
    emoji: '🤝',
    when: 'Bidding farewell to family and friends',
    whenBn: 'পরিবার ও বন্ধুদের বিদায় জানানোর সময়',
    arabic: 'أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ',
    translit: 'Astawdiʿullāha dīnaka wa amānataka wa khawātīma ʿamalik',
    meaning: 'I entrust to Allah your religion, your trust, and the final outcome of your deeds.',
    meaningBn: 'তোমার দ্বীন, তোমার আমানত ও তোমার আমলের শেষ পরিণতি আল্লাহর কাছে সোপর্দ করলাম।',
    source: 'Sunan Abī Dāwūd 2600',
    url: 'https://sunnah.com/abudawud:2600',
    grade: 'Ṣaḥīḥ (al-Albānī)',
  },
  {
    id: 'riding',
    emoji: '🚌',
    when: 'Once seated in the car, bus, train or plane',
    whenBn: 'গাড়ি, বাস, ট্রেন বা বিমানে বসার পর',
    arabic:
      'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الْأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ، وَكَآبَةِ الْمَنْظَرِ، وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ',
    translit:
      'Allāhu akbar (×3). Subḥānalladhī sakhkhara lanā hādhā wa mā kunnā lahū muqrinīn, wa innā ilā rabbinā lamunqalibūn. Allāhumma innā nasʾaluka fī safarinā hādhal-birra wat-taqwā, wa minal-ʿamali mā tarḍā. Allāhumma hawwin ʿalaynā safaranā hādhā waṭwi ʿannā buʿdah. Allāhumma antaṣ-ṣāḥibu fis-safar, wal-khalīfatu fil-ahl. Allāhumma innī aʿūdhu bika min waʿthāʾis-safar, wa kaʾābatil-manẓar, wa sūʾil-munqalabi fil-māli wal-ahl.',
    meaning:
      'Allah is the Greatest (×3). Glory be to Him who has placed this at our service, for we could never have done it ourselves, and to our Lord we shall surely return. O Allah, we ask You on this journey for righteousness and piety, and deeds that please You. O Allah, make this journey easy for us and fold up its distance. O Allah, You are the Companion on the journey and the Guardian of the family. O Allah, I seek refuge with You from the hardship of the journey, from gloomy sights, and from finding, on return, an evil change in property and family.',
    meaningBn:
      'আল্লাহ সবচেয়ে বড় (৩ বার)। পবিত্র তিনি, যিনি একে আমাদের বশীভূত করেছেন, আমরা নিজেরা একে বশ করতে পারতাম না, আর অবশ্যই আমরা আমাদের রবের কাছে ফিরে যাব। হে আল্লাহ, এই সফরে আমরা তোমার কাছে নেকি, তাকওয়া ও তোমার পছন্দনীয় আমল চাই। হে আল্লাহ, এই সফর আমাদের জন্য সহজ করো এবং এর দূরত্ব সংক্ষিপ্ত করো। হে আল্লাহ, তুমিই সফরের সাথী এবং পরিবারের তত্ত্বাবধায়ক। হে আল্লাহ, আমি তোমার আশ্রয় চাই সফরের কষ্ট থেকে, বিষণ্ন দৃশ্য থেকে, এবং ফিরে এসে সম্পদ ও পরিবারে মন্দ পরিবর্তন দেখা থেকে।',
    source: 'Ṣaḥīḥ Muslim 1342',
    url: 'https://sunnah.com/muslim:1342',
    grade: 'Ṣaḥīḥ',
  },
  {
    id: 'up_down',
    emoji: '⛰️',
    when: 'Going up (take-off, a hill) and coming down',
    whenBn: 'উপরে ওঠার সময় (টেক-অফ, পাহাড়) ও নামার সময়',
    arabic: 'اللَّهُ أَكْبَرُ … سُبْحَانَ اللَّهِ',
    translit: 'Allāhu akbar (going up) … Subḥānallāh (coming down)',
    meaning:
      'Jābir: whenever we went up we said “Allāhu akbar”, and whenever we went down we said “Subḥānallāh”.',
    meaningBn: 'জাবির (রা.): আমরা উপরে উঠতে “আল্লাহু আকবার” আর নিচে নামতে “সুবহানাল্লাহ” বলতাম।',
    source: 'Ṣaḥīḥ al-Bukhārī 2993',
    url: 'https://sunnah.com/bukhari:2993',
    grade: 'Ṣaḥīḥ',
  },
  {
    id: 'stopping',
    emoji: '🏕️',
    when: 'Arriving at a hotel, rest stop or any new place',
    whenBn: 'হোটেল, বিরতিস্থল বা নতুন কোনো জায়গায় পৌঁছালে',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translit: 'Aʿūdhu bi-kalimātillāhit-tāmmāti min sharri mā khalaq',
    meaning:
      'I seek refuge in the perfect words of Allah from the evil of what He has created. (Nothing will harm him until he leaves that place.)',
    meaningBn:
      'আল্লাহর পরিপূর্ণ বাণীসমূহের আশ্রয় চাই তাঁর সৃষ্টির অনিষ্ট থেকে। (সে জায়গা ছাড়া পর্যন্ত কিছুই তার ক্ষতি করবে না।)',
    source: 'Ṣaḥīḥ Muslim 2708',
    url: 'https://sunnah.com/muslim:2708',
    grade: 'Ṣaḥīḥ',
  },
  {
    id: 'returning',
    emoji: '🏡',
    when: 'On the way home (the riding du‘ā, then add this)',
    whenBn: 'ফেরার পথে (বাহনের দোয়ার পর এটি যোগ করুন)',
    arabic: 'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ',
    translit: 'Āyibūna, tāʾibūna, ʿābidūna, li-rabbinā ḥāmidūn',
    meaning: 'We return, repenting, worshipping, and praising our Lord.',
    meaningBn: 'আমরা প্রত্যাবর্তনকারী, তাওবাকারী, ইবাদতকারী, আমাদের রবের প্রশংসাকারী।',
    source: 'Ṣaḥīḥ Muslim 1342',
    url: 'https://sunnah.com/muslim:1342',
    grade: 'Ṣaḥīḥ',
    returning: true,
  },
];

// Per-day "said it" marks for the du'a checklist. Device-local on purpose: a
// tiny daily habit tracker, not account data.
export function getDuasSaid(today: string): string[] {
  try {
    const raw = localStorage.getItem(DUAS_SAID_KEY);
    const p = raw ? (JSON.parse(raw) as { date?: string; ids?: unknown }) : null;
    return p?.date === today && Array.isArray(p.ids)
      ? p.ids.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function setDuasSaid(today: string, ids: string[]): void {
  try {
    localStorage.setItem(DUAS_SAID_KEY, JSON.stringify({ date: today, ids }));
  } catch {
    /* private mode */
  }
}
