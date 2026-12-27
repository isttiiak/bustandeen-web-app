import AdminAccount from '../models/AdminAccount.js';
import { bangladeshDay } from '../utils/bangladeshDay.js';
import { countOf, oncePer, type Outcome } from './adminMailOnce.js';
import { mailAdmin } from './adminNotify.service.js';
import type { CronResult } from './cron.service.js';
import { moonDue, type MoonDue } from './moonSighting.service.js';

/** 19:00 and 21:00 in Bangladesh (their own jobs) and 08:00 (admin-morning).
 *  Vercel calls a job at any minute within its hour. */
export type MoonSlot = 'evening' | 'night' | 'morning';

interface Mail {
  subject: string;
  lines: string[];
}

const longDate = (day: string): string => {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(
      new Date(`${day}T12:00:00Z`)
    );
  return `${part({ weekday: 'long' })} ${part({ day: 'numeric', month: 'long', year: 'numeric' })}`;
};

const OFF_NOTE = 'You can turn this email off under My account in the panel.';

/** "It is one of these: ...", or why the two dates cannot be counted. */
const possibleDates = (due: MoonDue): string[] =>
  due.dates
    ? due.dates.map((day, i) => `${longDate(day)} (${due.previousName} has ${29 + i} days)`)
    : [
        `${due.previousName} was not entered, so the two possible dates cannot be counted. Please take the date from the announcement.`,
      ];

/** What people in Bangladesh cannot know until the date is entered. */
const untilThen = (due: MoonDue, slot: MoonSlot): string => {
  if (due.hijriMonth === 10) {
    if (due.dates && due.dayCount === 29 && slot === 'night')
      return 'people in Bangladesh cannot see whether tomorrow is Eid or the 30th fast.';
    if (due.dates && due.dayCount === 30 && slot === 'morning')
      return 'people in Bangladesh cannot see whether today is Eid or the 30th fast.';
    return 'the date of Eid that people in Bangladesh see is only an estimate.';
  }
  return due.hijriMonth === 9
    ? 'the date of the first fast that people in Bangladesh see is only an estimate.'
    : 'the dates of Arafah and Eid al-Adha that people in Bangladesh see are only an estimate.';
};

/** The email for this slot, or null when none is due. */
const mailFor = (due: MoonDue, slot: MoonSlot): Mail | null => {
  const month = `${due.monthName} ${due.hijriYear}`;
  if (slot === 'evening' && due.dayCount === 29) {
    const today = due.dates
      ? `Today is 29 ${due.previousName} in Bangladesh.`
      : `By our estimate, today is 29 ${due.previousName} in Bangladesh.`;
    return {
      subject: `Moon sighting tonight: ${month}`,
      lines: [
        `${today} The moon committee's announcement is due this evening.`,
        `When it is out, please enter the first day of ${month}.${due.dates ? ' It is one of these:' : ''}`,
        ...possibleDates(due),
        ...(due.important ? [] : [OFF_NOTE]),
      ],
    };
  }
  // After that, only the months that decide a fast or an Eid: the same night,
  // then every morning and evening.
  if (!due.important) return null;
  if (due.dayCount === 29 ? slot !== 'night' : slot === 'night') return null;
  return {
    subject: `Still needed: the first day of ${month}`,
    lines: [
      `${month} has not been entered yet.`,
      ...(slot === 'morning'
        ? []
        : [...(due.dates ? ['It is one of these:'] : []), ...possibleDates(due)]),
      `Please enter what the committee announced. Until then, ${untilThen(due, slot)}`,
      'This email comes again until the date is entered.',
    ],
  };
};

/**
 * Reminds those who can enter a record (the Servant and the general Ansar)
 * that Bangladesh's announcement is due. For Ramadan, Shawwal and Dhul Hijjah
 * it also goes to those who turned the daily email off. Null: nothing was due.
 */
export const sendMoonReminder = async (
  slot: MoonSlot,
  now = new Date()
): Promise<Outcome[] | null> => {
  const day = bangladeshDay(now);
  const due = await moonDue(day);
  const mail = due && mailFor(due, slot);
  if (!mail) return null;
  const admins = await AdminAccount.find({
    active: true,
    // Not the sealed spare Servant: nobody reads its mail.
    spare: { $ne: true },
    $or: [{ role: 'servant' }, { ansarDomain: 'general' }],
    ...(due.important ? {} : { 'emailChoices.digest': { $ne: false } }),
  });
  return Promise.all(
    admins.map((admin) =>
      oncePer(admin, 'moonMailSlot', `${day} ${slot}`, () =>
        mailAdmin({
          to: admin.email,
          ...mail,
          page: '/admin/moon-sighting',
          linkText: 'Enter the date',
        })
      )
    )
  );
};

/** The two evening jobs. On most days nothing is due. */
export const runMoonReminder = async (
  slot: 'evening' | 'night',
  now = new Date()
): Promise<CronResult> => {
  const outcomes = await sendMoonReminder(slot, now);
  if (!outcomes) return { ok: true, detail: 'No reminder was due' };
  const failed = countOf(outcomes, 'failed');
  return {
    ok: failed === 0,
    detail: `${countOf(outcomes, 'sent')} reminders sent, ${failed} failed`,
  };
};
