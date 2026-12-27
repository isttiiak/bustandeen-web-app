// Which React Query results are saved to IndexedDB (main.tsx) so a reload paints
// at once. The saved copy is plain text in the browser, which may be shared or
// borrowed, or belong to a friend. So this is a list of what MAY be saved: an
// answer that is not named here is never written to the device.
//
// Left out on purpose, for everybody (one rule, whatever the account's gender):
//  - `cycle`: Rayhanah data, which the server keeps encrypted (fieldCrypto);
//  - `social`: a friend's row can say `onCycle`, and it would sit in the browser
//    of the friend she shares it with. Friends' names and nudges go with it;
//  - `salat`, `fasting`, `quran`, `hifz`, `insights`: no answer names her excused
//    days, but the server steps over them, so days with nothing logged beside a
//    streak that goes on, or a count that skips them, shows which days they were;
//  - `quran-notes` (personal notes) and `sadaqah-mine` (a donor's own history).
// Two parts of those areas may be saved: today's prayers and today's fast, which
// look the same as a day not logged yet, and the text of a tafsir.
//
// Demo answers are never saved (U9): a later real sign-in must not start from them.
// Only successful results are saved. A change made offline is never saved here
// either (main.tsx): the outboxes keep what can be sent again.

/** Query key roots whose answers do not depend on a sister's excused days. */
const MAY_BE_SAVED: readonly unknown[] = [
  'adhkar',
  'analytics', // zikr totals, streak and goal: the server does not read her days for them
  'announcement',
  'calendar',
  'references',
  'sadaqah', // public figures and the payment numbers
  'statsResets',
  'tanzil',
  'user',
  'zikr',
];

/** The running dates, by the area's own day (core dayModel.ts). */
interface RunningDays {
  salat: string;
  fasting: string;
}

export function shouldPersistQuery(
  queryKey: readonly unknown[],
  status: string,
  isDemoMode: boolean,
  today: RunningDays
): boolean {
  if (isDemoMode || status !== 'success') return false;
  const [root, part, date] = queryKey;
  if (root === 'salat' || root === 'fasting') return part === 'log' && date === today[root];
  if (root === 'quran') return part === 'tafsir';
  return MAY_BE_SAVED.includes(root);
}
