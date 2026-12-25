// The yearly reminder on the person's birth date. It is not a celebration and adds no
// worship: one card on Home that day, and a page of things that are good on any day.
// Everything is worked out on the device, on the civil date at the person's place
// (`fastDate`), never the counter day.

/** Whole years on `today` (both YYYY-MM-DD). Someone born on 29 February turns a year older
 * on 1 March of a common year. */
export function ageInYears(birthDate: string | null | undefined, today: string): number | null {
  const birth = birthDate?.slice(0, 10);
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return null;
  const years =
    Number(today.slice(0, 4)) -
    Number(birth.slice(0, 4)) -
    (today.slice(5) < birth.slice(5) ? 1 : 0);
  return years >= 0 && years < 130 ? years : null;
}

/** Up to 39: encouraged to do more. At 40: the dua of Quran 46:15. After: keep on, and add. */
export type LifeStage = 'young' | 'forty' | 'later';

export function lifeStage(age: number): LifeStage {
  if (age === 40) return 'forty';
  return age < 40 ? 'young' : 'later';
}

export interface Birthday {
  /** The latest one, YYYY-MM-DD: today, or a day in the past year. */
  date: string;
  age: number;
  isToday: boolean;
  stage: LifeStage;
}

const isLeap = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** The latest birthday on or before `today`; null without a usable date or before the first. */
export function latestBirthday(
  birthDate: string | null | undefined,
  today: string
): Birthday | null {
  const age = ageInYears(birthDate, today);
  if (!birthDate || !age) return null;
  const year = Number(birthDate.slice(0, 4)) + age;
  const monthDay = birthDate.slice(5, 10);
  const date = `${year}-${monthDay === '02-29' && !isLeap(year) ? '03-01' : monthDay}`;
  return { date, age, isToday: date === today, stage: lifeStage(age) };
}

/** The demo has no profile on a server; this lets its visitors open the page. */
export const DEMO_BIRTH_DATE = '1998-03-04';

// ── What the person writes on the page ──────────────────────────────────────
// Kept in this browser only, per account: never sent to the server, so it is not in the
// backup and it is gone when the site's data is cleared (the page says so).

export interface BirthdayNotes {
  thanks: string;
  intention: string;
}

export const NOTE_MAX = 500;
const notesKey = (uid: string) => `bustandeen_birthday_notes:${uid}`;

export function readBirthdayNotes(uid: string | undefined): BirthdayNotes {
  const empty = { thanks: '', intention: '' };
  if (!uid) return empty;
  try {
    const raw = JSON.parse(localStorage.getItem(notesKey(uid)) ?? '{}') as Partial<
      Record<keyof BirthdayNotes, unknown>
    > | null;
    return {
      thanks: typeof raw?.thanks === 'string' ? raw.thanks : '',
      intention: typeof raw?.intention === 'string' ? raw.intention : '',
    };
  } catch {
    return empty;
  }
}

/** False when the browser refused to store them. */
export function saveBirthdayNotes(uid: string, notes: BirthdayNotes): boolean {
  const thanks = notes.thanks.trim().slice(0, NOTE_MAX);
  const intention = notes.intention.trim().slice(0, NOTE_MAX);
  try {
    if (thanks || intention)
      localStorage.setItem(notesKey(uid), JSON.stringify({ thanks, intention }));
    else localStorage.removeItem(notesKey(uid));
    return true;
  } catch {
    return false;
  }
}

/** When the account is deleted. */
export function forgetBirthdayNotes(uid: string): void {
  try {
    localStorage.removeItem(notesKey(uid));
  } catch {
    /* storage blocked: nothing was kept either */
  }
}
