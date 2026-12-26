import MoonSighting, { type IMoonSighting } from '../models/MoonSighting.js';
import {
  MAX_RECORD_SHIFT,
  addDays,
  daysBetween,
  nextHijriMonth,
  previousHijriMonth,
  recordShift,
  ummAlQura,
} from '../utils/hijri.js';

/** What devices receive: the active records only, oldest first per country. */
export interface PublicMoonSighting {
  id: string;
  country: string;
  hijriYear: number;
  hijriMonth: number;
  startDate: string;
  /** For app builds from before v5.157.0 (shift model): the first day of the
   * shift (the day before a late start, so Umm al-Qura's 1st is not shown a
   * day early) and the shift clamped to -1..+1. */
  effectiveFrom: string;
  offset: number;
  note: string;
  sourceUrl?: string;
}

class MoonSightingError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function toPublic(r: IMoonSighting): PublicMoonSighting {
  const shift = recordShift(r) ?? 0;
  return {
    id: String(r._id),
    country: r.country,
    hijriYear: r.hijriYear,
    hijriMonth: r.hijriMonth,
    startDate: r.startDate,
    effectiveFrom: shift < 0 ? addDays(r.startDate, -1) : r.startDate,
    offset: Math.max(-1, Math.min(1, shift)),
    note: r.note,
    ...(r.sourceUrl ? { sourceUrl: r.sourceUrl } : {}),
  };
}

export async function listActive(): Promise<PublicMoonSighting[]> {
  const rows = await MoonSighting.find({ active: true }).sort({ country: 1, startDate: 1 });
  return rows.map(toPublic);
}

/** Admin view: every record, newest first, including deactivated ones. */
export async function listAll(): Promise<IMoonSighting[]> {
  return MoonSighting.find({}).sort({ startDate: -1, createdAt: -1 }).limit(500);
}

export interface NewMoonSighting {
  country: string;
  hijriYear: number;
  hijriMonth: number;
  startDate: string;
  note: string;
  sourceUrl?: string;
}

/**
 * Checks that the announcement can be true before it reaches every device:
 * near Umm al-Qura's 1st of the month, one per month, and 29 or 30 days from
 * the neighbouring months' records.
 */
export async function create(
  input: NewMoonSighting,
  createdBy: string,
  replaces?: string
): Promise<IMoonSighting> {
  if (recordShift(input) === null) {
    throw new MoonSightingError(
      `The start date must be within ${MAX_RECORD_SHIFT} days of Umm al-Qura's 1st of that month.`
    );
  }
  // $eq: these come from the request, so they can only ever be values.
  const country = { $eq: input.country };
  const same = await MoonSighting.findOne({
    active: true,
    country,
    hijriYear: { $eq: input.hijriYear },
    hijriMonth: { $eq: input.hijriMonth },
  }).lean();
  if (same && !replaces) {
    throw new MoonSightingError(
      'This month already has a record for this country. Deactivate it first to replace it.',
      409
    );
  }
  if (replaces && String(same?._id) !== replaces) throw changedMeanwhile();
  const prev = previousHijriMonth(input.hijriYear, input.hijriMonth);
  const next = nextHijriMonth(input.hijriYear, input.hijriMonth);
  const neighbours = await MoonSighting.find({
    active: true,
    country,
    $or: [
      { hijriYear: prev.year, hijriMonth: prev.month },
      { hijriYear: next.year, hijriMonth: next.month },
    ],
  });
  for (const n of neighbours) {
    const before = n.hijriYear === prev.year && n.hijriMonth === prev.month;
    const length = before
      ? daysBetween(n.startDate, input.startDate)
      : daysBetween(input.startDate, n.startDate);
    if (length !== 29 && length !== 30) {
      throw new MoonSightingError(
        `A Hijri month has 29 or 30 days; with the ${before ? 'previous' : 'next'} month's record (${n.startDate}) this one would have ${length}.`
      );
    }
  }
  return same
    ? replace(same, input, createdBy)
    : MoonSighting.create({ ...input, createdBy, active: true });
}

const changedMeanwhile = () =>
  new MoonSightingError('This record was changed meanwhile. Reload the page and look again.', 409);

/**
 * Puts the new announcement in the active record in one write, so devices are
 * never without this month's record. The old one is kept, deactivated, as when
 * it is withdrawn by hand.
 */
async function replace(
  old: Pick<IMoonSighting, '_id' | 'updatedAt'> &
    NewMoonSighting & { createdBy: string; createdAt: Date },
  input: NewMoonSighting,
  by: string
): Promise<IMoonSighting> {
  const now = new Date();
  const { startDate, note, sourceUrl } = input;
  const kept = await MoonSighting.create({
    country: old.country,
    hijriYear: old.hijriYear,
    hijriMonth: old.hijriMonth,
    startDate: old.startDate,
    note: old.note,
    ...(old.sourceUrl ? { sourceUrl: old.sourceUrl } : {}),
    createdBy: old.createdBy,
    createdAt: old.createdAt,
    active: false,
    deactivatedBy: by,
    deactivatedAt: now,
  });
  const saved = await MoonSighting.findOneAndUpdate(
    { _id: old._id, active: true, updatedAt: old.updatedAt },
    {
      $set: { startDate, note, createdBy: by, createdAt: now, ...(sourceUrl ? { sourceUrl } : {}) },
      ...(sourceUrl ? {} : { $unset: { sourceUrl: 1 } }),
    },
    { returnDocument: 'after', overwriteImmutable: true }
  );
  if (saved) return saved;
  // Another admin was first: nothing was replaced, so there is nothing to keep.
  await MoonSighting.deleteOne({ _id: kept._id });
  throw changedMeanwhile();
}

export async function deactivate(id: string, by: string): Promise<IMoonSighting | null> {
  return MoonSighting.findOneAndUpdate(
    { _id: id, active: true },
    { $set: { active: false, deactivatedBy: by, deactivatedAt: new Date() } },
    { returnDocument: 'after' }
  );
}

const COUNTRY = 'BD';
const MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Akhir",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhul Qa'dah",
  'Dhul Hijjah',
];
/** The 30th and two days more, in case the 29th was missed. */
const REMIND_UNTIL_DAY = 32;

/** The months whose start decides a fast or an Eid (Ramadan, Shawwal, Dhul
 *  Hijjah): these stay due until they are entered. */
const IMPORTANT_MONTHS = [9, 10, 12];

export interface AwaitedMonth {
  hijriYear: number;
  hijriMonth: number;
  monthName: string;
}

export interface MoonDue extends AwaitedMonth {
  important: boolean;
  /** The day of the month before, counted on past its 30th. */
  dayCount: number;
  previousName: string;
  /** The two dates it can begin on (the month before has 29 or 30 days), or
   *  null when the month before was not entered. */
  dates: [string, string] | null;
}

/**
 * The month whose start Bangladesh's committee announces around `day`, from
 * the 29th of the month before, or null: no reminder is due, or its record is
 * already there (N14). Counted from the latest record, else from Umm al-Qura
 * shifted like it, as the app does. Only a reminder: an admin always enters
 * the announcement, nothing here sets a date.
 */
export async function moonDue(day: string): Promise<MoonDue | null> {
  const [last] = await MoonSighting.find({
    active: true,
    country: COUNTRY,
    startDate: { $lte: day },
  })
    .sort({ startDate: -1 })
    .limit(1)
    .lean();
  const counted = last ? daysBetween(last.startDate, day) + 1 : Infinity;

  let awaited: { year: number; month: number };
  let dayCount: number;
  if (last && counted <= REMIND_UNTIL_DAY) {
    if (counted < 29) return null;
    awaited = nextHijriMonth(last.hijriYear, last.hijriMonth);
    dayCount = counted;
  } else {
    const h = ummAlQura(addDays(day, last ? (recordShift(last) ?? 0) : 0));
    if (h.day >= 29) {
      awaited = nextHijriMonth(h.year, h.month);
      dayCount = h.day;
    } else if (h.day <= REMIND_UNTIL_DAY - 30 || IMPORTANT_MONTHS.includes(h.month)) {
      awaited = h;
      dayCount = 30 + h.day;
    } else return null;
  }
  const { year: hijriYear, month: hijriMonth } = awaited;
  const before = previousHijriMonth(hijriYear, hijriMonth);
  const records = await MoonSighting.find({
    active: true,
    country: COUNTRY,
    $or: [
      { hijriYear, hijriMonth },
      { hijriYear: before.year, hijriMonth: before.month },
    ],
  }).lean();
  if (records.some((r) => r.hijriMonth === hijriMonth)) return null;
  const start = records[0]?.startDate;
  return {
    hijriYear,
    hijriMonth,
    monthName: MONTHS[hijriMonth - 1] ?? '',
    important: IMPORTANT_MONTHS.includes(hijriMonth),
    dayCount,
    previousName: MONTHS[before.month - 1] ?? '',
    dates: start ? [addDays(start, 29), addDays(start, 30)] : null,
  };
}

/** The month the panel's home page and the daily email ask for. */
export async function awaitedMonth(day: string): Promise<AwaitedMonth | null> {
  const due = await moonDue(day);
  return due && { hijriYear: due.hijriYear, hijriMonth: due.hijriMonth, monthName: due.monthName };
}
