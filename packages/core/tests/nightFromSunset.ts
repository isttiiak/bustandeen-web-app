// What 0.20.0 changed on purpose, applied to the older records (they are not rewritten): the middle and the last third
// of the night are counted from sunset, not from ʿIshāʾ (owner, 2027-01-02). The sums are written out here a second
// time, apart from the source, so the replays check the rule and that nothing else moved. Used by core's replays and
// the website's (frontend/src/utils/prayerTimes.recorded.test.ts and dayTimeline.recorded.test.ts).

const DAY = 86_400_000;

/** One night in ms; NaN where the sun gives no time. */
export interface NightMs {
  sunset: number;
  isha: number;
  fajr: number;
}

const whole = (n: number) => (Number.isNaN(n) ? 'NaN' : Math.trunc(n));

/** The night's two moments, as recorded values. */
export function reckon({ sunset, isha, fajr }: NightMs) {
  const from = Number.isNaN(sunset) ? isha : sunset; // polar night: from ʿIshāʾ, as before
  const middle = from + (fajr - from) / 2;
  const third = from + ((fajr - from) * 2) / 3;
  const ishaFirst = middle <= isha; // ʿIshāʾ begins after the middle: only Fajr is left
  return {
    earlyEnd: whole(ishaFirst ? fajr : middle),
    tahajjud: whole(third < isha ? isha : third),
    fajr: whole(fajr),
    /** [before the middle, the end that counts] at `now`. */
    phase: (now: number): [boolean, number | string] =>
      !ishaFirst && now < Math.trunc(middle) ? [true, whole(middle)] : [false, whole(fajr)],
    opened: (now: number) => now >= Math.trunc(third < isha ? isha : third),
  };
}

/** The night at `now` the way a call without a place sees it: the day's times - 24 h or + 24 h. */
export function nightWithoutPlace(day: NightMs, now: number): NightMs {
  const before = now < day.fajr;
  return {
    sunset: day.sunset - (before ? DAY : 0),
    isha: day.isha - (before ? DAY : 0),
    fajr: day.fajr + (before ? 0 : DAY),
  };
}

const num = (v: unknown) => (typeof v === 'number' ? v : NaN);

/** prayerTimes.recorded.json with the night counted from sunset. */
export function prayerTimesFromSunset(recorded: Record<string, unknown>): Record<string, unknown> {
  const out = structuredClone(recorded);
  for (const key of Object.keys(out).filter((k) => k.startsWith('widget|'))) {
    const t = (out[key.replace('widget|', 'times|')] as { default: unknown[] }).default;
    const day: NightMs = { fajr: num(t[0]), isha: num(t[6]), sunset: num(t[7]) };
    const { derived, rows } = out[key] as { derived: { ends: unknown[] }; rows: unknown[][] };
    derived.ends[4] = reckon(nightWithoutPlace(day, day.fajr)).earlyEnd;
    for (const row of rows) {
      const now = num(row[0]);
      const night = reckon(nightWithoutPlace(day, now));
      const phase = night.phase(now);
      if (row[2] === 'isha') [row[4], row[3]] = phase;
      if (night.opened(now)) {
        row[5] = 'tahajjud';
        row[11] = ['tahajjud', 'Tahajjud', '🌙', night.tahajjud, night.fajr];
      }
      row[13] = phase;
    }
  }
  return out;
}
