// Days with extra-recommended ṣadaqah virtue, beyond the ordinary everyday
// reward — surfaced as a persistent homepage card (SadaqahVirtueCard.tsx),
// distinct from the general "Islamic special day" widget which links to a
// significance/todos page, not straight to /sadaqah.
//
// AUTHENTICITY POLICY (same discipline as sunnahGuide.ts/islamicCalendar.ts):
// every claim here is either a direct, verified ḥadīth already cited
// elsewhere in this app, or explicitly attributed to a named scholar's own
// teaching rather than presented as a ḥadīth itself. In particular:
// "ṣadaqah on Friday specifically" is NOT a standalone Prophetic ḥadīth —
// it is Ibn al-Qayyim's own analysis in Zād al-Maʿād, and must stay
// attributed to him as scholarly teaching, never implied to be a ḥadīth
// with its own authenticity grade.

import { getHijriToday, getTodaySpecialDays } from './islamicCalendar.js';
import { getRamadanWindow } from './ramadan.js';

interface SadaqahVirtueReference {
  text: string;
  url: string;
  grade: string;
}

export interface SadaqahVirtueDay {
  id: string;
  icon: string;
  title: string;
  desc: string;
  reference: SadaqahVirtueReference;
}

const SADAQAH_VIRTUE_DAYS: SadaqahVirtueDay[] = [
  {
    id: 'friday',
    icon: '🤲',
    title: "It's Jumu'ah: a blessed day to give",
    desc: 'Ibn al-Qayyim taught that charity on Friday, compared with the other days of the week, is like charity in Ramadan compared with the other months. The Prophet ﷺ said that charity does not decrease wealth.',
    reference: {
      text: 'Ibn al-Qayyim (Zād al-Maʿād) on Friday\'s merit; "Charity does not decrease wealth" · Ṣaḥīḥ Muslim 2588',
      url: 'https://sunnah.com/muslim:2588',
      grade: "Ṣaḥīḥ (the wealth ḥadīth) · scholarly teaching (Friday's own merit)",
    },
  },
  {
    id: 'ramadan',
    icon: '🌙',
    title: "It's Ramadan: a month of giving",
    desc: 'The Prophet ﷺ was the most generous of people, and he was at his most generous in Ramadan.',
    reference: {
      text: '"Allah\'s Messenger ﷺ was the most generous of all the people, and he used to reach the peak in generosity in the month of Ramaḍān." · Ṣaḥīḥ al-Bukhārī 6',
      url: 'https://sunnah.com/bukhari:6',
      grade: 'Ṣaḥīḥ',
    },
  },
  {
    id: 'dhul_hijjah_first10',
    icon: '🌟',
    title: 'The first 10 days of Dhul Ḥijjah: a time to give',
    desc: 'In no other days are righteous deeds more beloved to Allah than in these ten, and charity is one of those deeds.',
    reference: {
      text: '"There are no days in which righteous deeds are more beloved to Allah than these ten days." · Jāmiʿ al-Tirmidhī 757',
      url: 'https://sunnah.com/tirmidhi:757',
      grade: 'Ṣaḥīḥ',
    },
  },
  {
    id: 'arafah',
    icon: '⛰️',
    title: 'The Day of Arafah: a blessed day to give',
    desc: 'Arafah is one of the ten days in which righteous deeds are most beloved to Allah, and charity is one of those deeds.',
    reference: {
      text: '"There are no days in which righteous deeds are more beloved to Allah than these ten days." · Jāmiʿ al-Tirmidhī 757',
      url: 'https://sunnah.com/tirmidhi:757',
      grade: 'Ṣaḥīḥ',
    },
  },
  {
    id: 'laylat_qadr',
    icon: '✨',
    title: 'An odd night of the last ten: seek Laylat al-Qadr',
    desc: 'Nobody knows for certain which night it is. The Prophet ﷺ told us to seek it in the odd nights of the last ten of Ramadan. Laylat al-Qadr is better than a thousand months.',
    reference: {
      text: '"The Night of Decree is better than a thousand months." · Quran 97:3 · "Seek it in the odd nights of the last ten of Ramadan." · Ṣaḥīḥ al-Bukhārī 2017',
      url: 'https://sunnah.com/bukhari:2017',
      grade: 'Ṣaḥīḥ',
    },
  },
];

const findDay = (id: string): SadaqahVirtueDay | null =>
  SADAQAH_VIRTUE_DAYS.find((d) => d.id === id) ?? null;

/**
 * Returns today's ṣadaqah-virtue highlight, if any — only one shows at once,
 * checked most-specific/greatest-virtue first. Laylat al-Qadr (an odd night
 * within the last 10 of Ramadan) outranks plain Ramadan; Arafah (9th Dhul
 * Ḥijjah) and the first-10-days entry never overlap (islamicCalendar.ts caps
 * the latter at day 8) so their order doesn't matter relative to each other.
 */
export function getTodaySadaqahVirtueDay(): SadaqahVirtueDay | null {
  const specialIds = new Set(getTodaySpecialDays().map((d) => d.id));

  if (specialIds.has('laylat_qadr')) return findDay('laylat_qadr');
  if (specialIds.has('arafah')) return findDay('arafah');
  if (specialIds.has('dhul_hijjah_first10')) return findDay('dhul_hijjah_first10');
  // Not on a day (or its eve) that may be Eid.
  if (getRamadanWindow().active && !getHijriToday()?.open) return findDay('ramadan');
  if (specialIds.has('friday')) return findDay('friday');

  return null;
}
