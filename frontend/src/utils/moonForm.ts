import {
  addDays,
  daysBetween,
  nextHijriMonth,
  recordShift,
  resolveHijriDay,
  ummAlQura,
  type HijriYmd,
  type MoonSightingRecord,
} from './hijriOffset.js';

// What the admin's moon-sighting form offers (step 4 of the Hijri date plan):
// a Hijri month has 29 or 30 days, so with the month before entered only two
// dates are possible. The server checks the same rules again on saving.

export const HIJRI_MONTHS = [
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

export interface MonthOfYear {
  year: number;
  month: number;
}
export interface FormRecord {
  _id: string;
  country: string;
  hijriYear: number;
  hijriMonth: number;
  startDate: string;
  active: boolean;
  createdBy: string;
}

export const monthName = (m: MonthOfYear): string => HIJRI_MONTHS[m.month - 1] ?? '';
export const monthText = (m: MonthOfYear): string => `${monthName(m)} ${m.year}`;
export const hijriText = (h: HijriYmd): string => `${h.day} ${monthText(h)}`;

/** "Saturday 9 January 2027", or without the year. */
export function longDate(day: string, withYear = true): string {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(
      new Date(`${day}T12:00:00Z`)
    );
  const date = part({
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' as const } : {}),
  });
  return `${part({ weekday: 'long' })} ${date}`;
}

export const previousMonth = ({ year, month }: MonthOfYear): MonthOfYear =>
  month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };

export const recordOf = (
  records: FormRecord[],
  country: string,
  m: MonthOfYear
): FormRecord | undefined =>
  records.find(
    (r) => r.active && r.country === country && r.hijriYear === m.year && r.hijriMonth === m.month
  );

/**
 * The month the form opens on, from the country's last record: the one after
 * it from the 29th on, when its announcement is due; before that the last one
 * itself, which is then shown as entered. Without a record, the month Umm
 * al-Qura is in or, from the 29th, the one after it.
 */
export function suggestedMonth(records: FormRecord[], country: string, today: string): MonthOfYear {
  const last = records
    .filter((r) => r.active && r.country === country)
    .sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
  if (!last) {
    const h = ummAlQura(today);
    return h.day >= 29 ? nextHijriMonth(h.year, h.month) : { year: h.year, month: h.month };
  }
  const dayCount = daysBetween(last.startDate, today) + 1;
  return dayCount >= 29
    ? nextHijriMonth(last.hijriYear, last.hijriMonth)
    : { year: last.hijriYear, month: last.hijriMonth };
}

/** The two dates the month can begin on, after the month before's 29th or 30th day. */
export const possibleDates = (before: FormRecord): [string, string] => [
  addDays(before.startDate, 29),
  addDays(before.startDate, 30),
];

/** Why a date cannot be saved, or null when it can. */
export function dateProblem(
  records: FormRecord[],
  country: string,
  m: MonthOfYear,
  startDate: string
): string | null {
  const wrongLength = (name: string, days: number, other: string) =>
    days === 29 || days === 30
      ? null
      : `${name} would then have ${days} days, so this cannot be saved. If the date of ${other} is wrong, change that record first.`;
  const before = recordOf(records, country, previousMonth(m));
  const after = recordOf(records, country, nextHijriMonth(m.year, m.month));
  const name = before && monthName(previousMonth(m));
  return (
    (before && name && wrongLength(name, daysBetween(before.startDate, startDate), name)) ||
    (after &&
      wrongLength(
        monthName(m),
        daysBetween(startDate, after.startDate),
        monthName(nextHijriMonth(m.year, m.month))
      )) ||
    (recordShift({ hijriYear: m.year, hijriMonth: m.month, startDate }) === null
      ? "This is more than 2 days from Umm al-Qura's 1st of the month, so it cannot be saved. Check the month and the date."
      : null)
  );
}

export interface PreviewDay {
  day: string;
  shown: HijriYmd;
  differs: boolean;
}

/** What devices on Automatic would show around the new month with this date. */
export function previewDays(
  records: FormRecord[],
  country: string,
  m: MonthOfYear,
  startDate: string
): PreviewDay[] {
  const toRecord = (r: Omit<FormRecord, 'active' | 'createdBy'>): MoonSightingRecord => ({
    id: r._id,
    country: r.country,
    hijriYear: r.hijriYear,
    hijriMonth: r.hijriMonth,
    startDate: r.startDate,
    effectiveFrom: r.startDate,
    offset: 0,
    note: '',
  });
  const replaced = recordOf(records, country, m);
  const all = [
    ...records.filter((r) => r.active && r !== replaced).map(toRecord),
    toRecord({ _id: 'draft', country, hijriYear: m.year, hijriMonth: m.month, startDate }),
  ];
  return Array.from({ length: 35 }, (_, i) => {
    const day = addDays(startDate, i - 3);
    const { hijri: shown } = resolveHijriDay({
      manual: false,
      userOffset: 0,
      country,
      records: all,
      day,
    });
    const uq = ummAlQura(day);
    const differs = shown.day !== uq.day || shown.month !== uq.month || shown.year !== uq.year;
    return { day, shown, differs };
  });
}

/** The note offered for Bangladesh; the admin can change it before saving. */
export const suggestedNote = (country: string, m: MonthOfYear, startDate: string): string =>
  country === 'BD'
    ? `National Moon Sighting Committee: ${monthText(m)} begins on ${longDate(startDate)}.`
    : '';
