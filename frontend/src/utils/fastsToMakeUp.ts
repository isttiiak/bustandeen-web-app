// The fasts still to be made up: a list of dates worked out from her own periods, and the number
// she entered herself for her other fasts (earlier years, illness, travel). Nothing is asked and
// nothing is added to a counter: when a period is corrected or removed, the list follows.
//
// It is worked out on the device, because only the device knows her Hijri dates (moon sighting,
// country or her own correction). GitHub issue 431 holds what a scholar still has to look at.

/** The list begins with Ramadan 1448 (about 8 February 2027). Fasts of earlier years are the
 * number she entered. The same day is in backend/src/services/cycle.service.ts. */
const FIRST_FAST_LIST_DAY = '2027-02-01';

export interface FastEpisode {
  from: string;
  /** null while she is excused now. */
  to: string | null;
}

interface FastDate {
  date: string;
  hijriYear: number;
  done: boolean;
}

export interface FastsToMakeUp {
  dates: FastDate[];
  /** The number she entered, and how many of it are left. */
  entered: number;
  enteredLeft: number;
  owed: number;
  left: number;
}

const nextDay = (ymd: string): string => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function fastsToMakeUp({
  episodes,
  entered,
  madeUp,
  madeUpDates,
  today,
  ramadanYear,
  running = true,
}: {
  episodes: readonly FastEpisode[];
  entered: number;
  /** All qaḍāʾ fasts kept, and the dates of those kept since FIRST_FAST_LIST_DAY. */
  madeUp: number;
  madeUpDates: readonly string[];
  today: string;
  /** The Hijri year of a day of Ramadan; null for every other day. */
  ramadanYear: (ymd: string) => number | null;
  /** false leaves out a period that is still going on. */
  running?: boolean;
}): FastsToMakeUp {
  const missed = new Map<string, number>();
  for (const ep of episodes) {
    if (ep.to === null && !running) continue;
    const last = ep.to === null || ep.to > today ? today : ep.to;
    for (
      let day = ep.from < FIRST_FAST_LIST_DAY ? FIRST_FAST_LIST_DAY : ep.from;
      day <= last;
      day = nextDay(day)
    ) {
      const year = ramadanYear(day);
      if (year !== null) missed.set(day, year);
    }
  }
  const dates = [...missed]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, hijriYear]) => ({ date, hijriYear, done: false }));

  // The entered number first, then the oldest date. A fast cannot make up a day that came after it.
  let enteredLeft = Math.max(0, entered - Math.max(0, madeUp - madeUpDates.length));
  for (const kept of [...madeUpDates].sort()) {
    if (enteredLeft > 0) {
      enteredLeft--;
      continue;
    }
    const oldest = dates.find((d) => !d.done && d.date < kept);
    if (oldest) oldest.done = true;
  }
  return {
    dates,
    entered,
    enteredLeft,
    owed: entered + dates.length,
    left: enteredLeft + dates.filter((d) => !d.done).length,
  };
}
