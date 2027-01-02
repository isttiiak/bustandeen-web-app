import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dayTimeline } from '../src/dayTimeline.js';
import {
  calcPrayerTimes,
  calcPrayerTimesForDay,
  getCurrentAndNextPrayer,
  getCurrentNaflWindow,
  getIshaEarlyEnd,
  getIshaPhase,
  getMandatoryWidget,
  getNight,
  getPrayerEndTime,
} from '../src/prayerTimes.js';
import {
  addDaysYmd,
  loadZoneLookup,
  placeOffsetMin,
  placeYmd,
  resetZoneLookupForTests,
} from '../src/placeClock.js';
import { configureCore, resetCoreForTests } from '../src/env.js';
import { nightWithoutPlace, reckon, type NightMs } from './nightFromSunset.js';

// Every answer about the night (ʿIshāʾ to Fajr) in core 0.8.0, recorded before the night math moved into one helper,
// on a phone in Asia/Dhaka (the tests' zone): the Tahajjud window (Home), ʿIshāʾ's end and phase, the Home widget and
// the current/next prayer around the night, and the Prayer Times page's ʿIshāʾ and Tahajjud entries. Nights: Dhaka in
// winter, summer and at the March equinox, London in June and December with its default method and with an 18° method (ʿIshāʾ after
// midnight in June), London on both clock-change nights, Reykjavik and Tromso in June, December and at the equinox. Moments: every
// 30 minutes over 48 hours, plus named ones (after ʿIshāʾ, around the Islamic midnight, between civil midnight and
// Fajr, in the last third, just before and after Fajr). Recorded once from 0.8.0, before the change; not rewritten.
// Since 0.20.0 the middle and the last third count from sunset: those answers must be exactly `nightFromSunset.ts`'s,
// and all the others as recorded.
const FILE = new URL('./night.recorded.json', import.meta.url);

const PLACES: Record<string, [number, number]> = {
  dhaka: [23.8103, 90.4125],
  london: [51.5074, -0.1278],
  reykjavik: [64.1466, -21.9426],
  tromso: [69.6492, 18.9553],
};
const ZONES: Record<string, string> = {
  '23.8103,90.4125': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '64.1466,-21.9426': 'Atlantic/Reykjavik',
  '69.6492,18.9553': 'Europe/Oslo',
};
const recordedMap = (lat: number, lng: number): string => {
  const zone = ZONES[`${lat},${lng}`];
  if (!zone) throw new Error(`no recorded zone for ${lat},${lng}`);
  return zone;
};

/** [place, method ('' = the country default), the place day whose evening starts the night]. */
const NIGHTS: [string, string, string][] = [
  ['dhaka', '', '2026-12-21'],
  ['dhaka', '', '2026-06-21'],
  ['dhaka', '', '2026-03-19'], // around the equinox the times move fastest
  ['london', '', '2026-06-21'],
  ['london', 'MuslimWorldLeague', '2026-06-21'],
  ['london', '', '2026-12-21'],
  ['london', 'MuslimWorldLeague', '2026-12-21'],
  ['london', '', '2026-03-28'], // the clocks go forward at 01:00 on the 29th
  ['london', '', '2026-10-24'], // the clocks go back at 02:00 on the 25th
  ['reykjavik', '', '2026-06-21'],
  ['reykjavik', '', '2026-12-21'],
  ['reykjavik', '', '2026-03-20'],
  ['tromso', '', '2026-06-21'],
  ['tromso', '', '2026-12-21'],
  ['tromso', '', '2026-03-20'],
];

class MemoryKv {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}

let store: MemoryKv;
beforeEach(() => {
  store = new MemoryKv();
  configureCore({
    kv: store,
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });
  resetZoneLookupForTests();
});
afterEach(() => {
  resetZoneLookupForTests();
  resetCoreForTests();
});

const ms = (d: Date | null | undefined) =>
  d ? (Number.isNaN(d.getTime()) ? 'NaN' : d.getTime()) : null;

/** The place's wall clock HH:MM on a day, as an instant. */
function wall(lat: number, lng: number, ymd: string, hhmm: string): Date {
  const guess = new Date(`${ymd}T${hhmm}:00Z`);
  return new Date(guess.getTime() - placeOffsetMin(lat, lng, guess) * 60_000);
}

/** The moments of one night, by name. */
function moments(lat: number, lng: number, day: string): [string, Date][] {
  const today = calcPrayerTimesForDay(lat, lng, day);
  const next = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const tomorrow = calcPrayerTimesForDay(lat, lng, next);
  const out: [string, Date][] = [];
  const start = wall(lat, lng, day, '12:00').getTime();
  for (let i = 0; i < 96; i++) {
    const at = new Date(start + i * 30 * 60_000);
    out.push([at.toISOString(), at]);
  }
  const isha = today.isha.getTime();
  const fajr = tomorrow.fajr.getTime();
  const add = (name: string, t: number) => {
    if (Number.isFinite(t)) out.push([name, new Date(t)]);
  };
  add('after-isha', isha + 30 * 60_000);
  for (const m of [-2, -1, 1, 2])
    add(`midnight${m > 0 ? '+' : ''}${m}m`, (isha + fajr) / 2 + m * 60_000);
  add('civil-midnight+30m', wall(lat, lng, next, '00:30').getTime());
  add('between-midnight-and-fajr', (wall(lat, lng, next, '00:00').getTime() + fajr) / 2);
  for (const m of [-2, -1, 1, 2, 30]) {
    add(`last-third${m > 0 ? '+' : ''}${m}m`, isha + ((fajr - isha) * 2) / 3 + m * 60_000);
  }
  add('fajr-5m', fajr - 5 * 60_000);
  add('fajr-1m', fajr - 60_000);
  add('fajr+1m', fajr + 60_000);
  add('fajr+5m', fajr + 5 * 60_000);
  return out;
}

type Place = { latitude: number; longitude: number } | undefined;

/** Every night answer at one moment. `place` undefined: the calls as released apps make them. */
function answers(lat: number, lng: number, now: Date, place: Place): Record<string, unknown> {
  const t = calcPrayerTimes(lat, lng, now);
  const n = getCurrentNaflWindow(t, now, place);
  const i = getIshaPhase(t, now, place);
  const w = getMandatoryWidget(t, now, place);
  const c = getCurrentAndNextPrayer(t, now, place);
  const tl = dayTimeline(t, place ?? null, now);
  const isha = tl.find((e) => e.id === 'isha');
  const tahajjud = tl.find((e) => e.id === 'tahajjud');
  return {
    nafl: n ? [n.id, ms(n.start), ms(n.end)] : null,
    ishaEnd: ms(getPrayerEndTime('isha', t, place)),
    phase: [i.best, ms(i.end)],
    widget: [
      w.currentMandatory,
      ms(w.currentMandatoryEnd),
      w.ishaBest,
      w.naflWindow ? [w.naflWindow.id, ms(w.naflWindow.start), ms(w.naflWindow.end)] : null,
      w.nextMandatory,
      ms(w.nextMandatoryTime),
    ],
    current: [c.current, c.next, ms(c.nextTime)],
    timelineIsha:
      isha?.kind === 'prayer' ? [ms(isha.time), ms(isha.endTime), ms(isha.finalEndTime)] : null,
    timelineTahajjud: tahajjud?.kind === 'nafl' ? [ms(tahajjud.start), ms(tahajjud.end)] : null,
  };
}

/** Every moment's answers. Without a place: the calls as released apps make them (the page's timeline, which always
 * had the place, is left out). */
async function collect(withPlace: boolean): Promise<Record<string, Record<string, unknown>>> {
  await loadZoneLookup();
  const out: Record<string, Record<string, unknown>> = {};
  for (const [key, method, day] of NIGHTS) {
    const [lat, lng] = PLACES[key]!;
    store.clear();
    if (method) store.setItem('bustandeen_calc_method', method);
    for (const [name, now] of moments(lat, lng, day)) {
      const row = answers(lat, lng, now, withPlace ? { latitude: lat, longitude: lng } : undefined);
      if (!withPlace) {
        delete row.timelineIsha;
        delete row.timelineTahajjud;
      }
      out[`${key}|${method || 'default'}|${day}|${name}`] = row;
    }
  }
  return out;
}

/** Runs `f` at every recorded moment, with the night's place and method set. */
async function eachMoment(
  f: (key: string, lat: number, lng: number, now: Date) => void
): Promise<void> {
  await loadZoneLookup();
  for (const [key, method, day] of NIGHTS) {
    const [lat, lng] = PLACES[key]!;
    store.clear();
    if (method) store.setItem('bustandeen_calc_method', method);
    for (const [name, now] of moments(lat, lng, day)) {
      f(`${key}|${method || 'default'}|${day}|${name}`, lat, lng, now);
    }
  }
}

const recorded = () =>
  JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Record<string, unknown>>;

/** How far the ±24 h shortcut was off at `now`, in ms: the real yesterday's ʿIshāʾ minus today's - 24 h, and the
 * real tomorrow's Fajr minus today's + 24 h. */
function shortcutError(lat: number, lng: number, now: Date): { start: number; end: number } {
  const t = calcPrayerTimes(lat, lng, now);
  const day = placeYmd(lat, lng, t.dhuhr);
  return {
    start:
      calcPrayerTimesForDay(lat, lng, addDaysYmd(day, -1)).isha.getTime() -
      (t.isha.getTime() - DAY),
    end:
      calcPrayerTimesForDay(lat, lng, addDaysYmd(day, 1)).fajr.getTime() - (t.fajr.getTime() + DAY),
  };
}
const DAY = 86_400_000;

function flat(v: unknown, path = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (Array.isArray(v)) v.forEach((x, i) => flat(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) flat(x, path ? `${path}.${k}` : k, out);
  } else out[path] = v;
  return out;
}

const sec = (n: number) => Math.round(n / 100) / 10;

/**
 * How far the shortcut was off, in seconds, per recorded night: the largest |real yesterday's ʿIshāʾ - (today's
 * ʿIshāʾ - 24 h)| and |real tomorrow's Fajr - (today's Fajr + 24 h)| over its moments. Every answer that moved with
 * the place moved by one of these (or the half or third of one: the Islamic midnight and the last third).
 */
const SHORTCUT_ERROR_S: Record<string, { start: number; end: number }> = {
  'dhaka|default|2026-12-21': { start: 60, end: 60 },
  'dhaka|default|2026-06-21': { start: 60, end: 60 },
  'dhaka|default|2026-03-19': { start: 60, end: 120 },
  'london|default|2026-06-21': { start: 60.5, end: 59.5 },
  'london|MuslimWorldLeague|2026-06-21': { start: 60.5, end: 59.5 },
  'london|default|2026-12-21': { start: 60, end: 60 },
  'london|MuslimWorldLeague|2026-12-21': { start: 60, end: 60 },
  'london|default|2026-03-28': { start: 120, end: 180 },
  'london|default|2026-10-24': { start: 120, end: 120 },
  'reykjavik|default|2026-06-21': { start: 59.5, end: 60 },
  'reykjavik|default|2026-12-21': { start: 60, end: 60 },
  'reykjavik|default|2026-03-20': { start: 300, end: 300 },
  // No ʿIshāʾ or Fajr at all (adhan gives none): nothing to move.
  'tromso|default|2026-06-21': { start: 0, end: 0 },
  'tromso|default|2026-12-21': { start: 60, end: 60 },
  'tromso|default|2026-03-20': { start: 600, end: 660 },
};

/**
 * A recorded row with the night counted from sunset: `at` is the night at that moment, `tonight` the one after
 * today's Fajr. The widget's other prayers, the next prayer and ʿIshāʾ's own time stay as recorded.
 */
function fromSunset(row: Record<string, unknown>, now: number, at: NightMs, tonight: NightMs) {
  const night = reckon(at);
  const [best, end] = night.phase(now);
  const nafl = night.opened(now) ? ['tahajjud', night.tahajjud, night.fajr] : row.nafl;
  const w = row.widget as unknown[];
  const isha = row.timelineIsha as unknown[] | null | undefined;
  return {
    ...row,
    nafl,
    ishaEnd: reckon(tonight).earlyEnd,
    phase: [best, end],
    widget: [w[0], w[0] === 'isha' ? end : w[1], w[0] === 'isha' ? best : w[2], nafl, w[4], w[5]],
    ...(isha ? { timelineIsha: [isha[0], night.earlyEnd, isha[2]] } : {}),
    ...(row.timelineTahajjud ? { timelineTahajjud: [night.tahajjud, night.fajr] } : {}),
  };
}

const nightMs = (evening: { sunset: Date; isha: Date }, fajr: Date): NightMs => ({
  sunset: evening.sunset.getTime(),
  isha: evening.isha.getTime(),
  fajr: fajr.getTime(),
});

describe('the night, as recorded in core 0.8.0', () => {
  it('without a place, every answer is exactly as in 0.8.0 but for the night counted from sunset', async () => {
    const now = await collect(false);
    const rec = recorded();
    expect(Object.keys(now).sort()).toEqual(Object.keys(rec).sort());
    await eachMoment((key, lat, lng, at) => {
      const { timelineIsha: _i, timelineTahajjud: _t, ...rest } = rec[key]!;
      const t = calcPrayerTimes(lat, lng, at);
      const day = nightMs(t, t.fajr);
      const night = nightWithoutPlace(day, at.getTime());
      const tonight = nightWithoutPlace(day, day.fajr);
      expect(now[key], key).toEqual(fromSunset(rest, at.getTime(), night, tonight));
    });
  });

  it('records the shortcut error of every night', async () => {
    const out: Record<string, { start: number; end: number }> = {};
    await eachMoment((key, lat, lng, now) => {
      const night = key.split('|').slice(0, 3).join('|');
      const e = shortcutError(lat, lng, now);
      const o = (out[night] ??= { start: 0, end: 0 });
      if (Number.isFinite(e.start)) o.start = Math.max(o.start, Math.abs(sec(e.start)));
      if (Number.isFinite(e.end)) o.end = Math.max(o.end, Math.abs(sec(e.end)));
    });
    expect(out).toEqual(SHORTCUT_ERROR_S);
  });

  it('with the place, the night is exactly the one from its real sunset, and the rest as in 0.8.0 but for the shortcut', async () => {
    const now = await collect(true);
    const rec = recorded();
    await eachMoment((key, lat, lng, at) => {
      const t = calcPrayerTimes(lat, lng, at);
      const day = placeYmd(lat, lng, t.dhuhr);
      const tonight = nightMs(t, calcPrayerTimesForDay(lat, lng, addDaysYmd(day, 1)).fajr);
      const night =
        at < t.fajr
          ? nightMs(calcPrayerTimesForDay(lat, lng, addDaysYmd(day, -1)), t.fajr)
          : tonight;
      const was = flat(fromSunset(rec[key]!, at.getTime(), night, tonight));
      const is = flat(now[key]);
      const e = shortcutError(lat, lng, at);
      // What is not the night itself: last night's ʿIshāʾ and tomorrow's Fajr, off by the whole shortcut error.
      const others = ['widget[1]', 'widget[5]', 'current[2]'];
      for (const k of new Set([...Object.keys(was), ...Object.keys(is)])) {
        if (was[k] === is[k]) continue;
        const d = (is[k] as number) - (was[k] as number);
        expect(
          others.includes(k) && [e.start, e.end].some((a) => Math.abs(d - a) <= 1),
          `${key} ${k} is ${String(is[k])}, expected ${String(was[k])}`
        ).toBe(true);
      }
    });
  });
});

describe('getNight', () => {
  it('with the place, is the real yesterday or tomorrow at the place', async () => {
    await eachMoment((key, lat, lng, now) => {
      const t = calcPrayerTimes(lat, lng, now);
      const day = placeYmd(lat, lng, t.dhuhr);
      const night = getNight(t, { latitude: lat, longitude: lng }, now);
      const [evening, end] =
        now < t.fajr
          ? [calcPrayerTimesForDay(lat, lng, addDaysYmd(day, -1)), t.fajr]
          : [t, calcPrayerTimesForDay(lat, lng, addDaysYmd(day, 1)).fajr];
      expect([ms(night.start), ms(night.sunset), ms(night.end)], key).toEqual([
        ms(evening.isha),
        ms(evening.sunset),
        ms(end),
      ]);
      const from = Number.isNaN(evening.sunset.getTime()) ? evening.isha : evening.sunset;
      if (Number.isNaN(from.getTime()) || Number.isNaN(end.getTime())) return;
      const len = end.getTime() - from.getTime();
      expect(Math.abs(night.middle.getTime() - (from.getTime() + len / 2)), key).toBeLessThan(1);
      expect(
        Math.abs(night.lastThirdStart.getTime() - (from.getTime() + (len * 2) / 3))
      ).toBeLessThan(1);
    });
  });

  it('without `now` is tonight, and without a place keeps the old ±24 h', async () => {
    await loadZoneLookup();
    const [lat, lng] = PLACES.dhaka!;
    const t = calcPrayerTimesForDay(lat, lng, '2026-12-21');
    const place = { latitude: lat, longitude: lng };
    expect(getNight(t, place).start).toEqual(t.isha);
    expect(getNight(t, place).end).toEqual(calcPrayerTimesForDay(lat, lng, '2026-12-22').fajr);
    const beforeFajr = new Date(t.fajr.getTime() - 60_000);
    expect(getNight(t, null, beforeFajr).start.getTime()).toBe(t.isha.getTime() - DAY);
    expect(getNight(t, undefined).end.getTime()).toBe(t.fajr.getTime() + DAY);
  });
});

describe('Home and the Prayer Times page read the same night', () => {
  it("Home's Tahajjud window (getCurrentNaflWindow) is the page's (dayTimeline), at every recorded moment", async () => {
    let seen = 0;
    await eachMoment((key, lat, lng, now) => {
      const place = { latitude: lat, longitude: lng };
      const t = calcPrayerTimes(lat, lng, now);
      const page = dayTimeline(t, place, now).find((e) => e.id === 'tahajjud');
      const home = getCurrentNaflWindow(t, now, place);
      if (page?.kind !== 'nafl') throw new Error(key);
      const inPage = now >= page.start && now < page.end;
      if (home?.id === 'tahajjud' || inPage) {
        seen++;
        expect(home && [home.id, ms(home.start), ms(home.end)], key).toEqual([
          'tahajjud',
          ms(page.start),
          ms(page.end),
        ]);
      }
      // The widget shows the same window.
      const w = getMandatoryWidget(t, now, place).naflWindow;
      expect(w && [w.id, ms(w.start), ms(w.end)], key).toEqual(
        home && [home.id, ms(home.start), ms(home.end)]
      );
    });
    expect(seen).toBeGreaterThan(100);
  });

  it("the middle of the night (getIshaPhase, getPrayerEndTime) is the page's ʿIshāʾ end, at every recorded moment", async () => {
    await eachMoment((key, lat, lng, now) => {
      const place = { latitude: lat, longitude: lng };
      const t = calcPrayerTimes(lat, lng, now);
      const page = dayTimeline(t, place, now).find((e) => e.id === 'isha');
      const phase = getIshaPhase(t, now, place);
      if (page?.kind !== 'prayer') throw new Error(key);
      const night = getNight(t, place, now);
      expect(ms(page.endTime), key).toBe(ms(getIshaEarlyEnd(night)));
      expect(ms(phase.end), key).toBe(ms(phase.best ? page.endTime : night.end));
      expect(phase.best, key).toBe(night.middle > night.start && now < night.middle);
      if (now >= t.fajr) expect(ms(getPrayerEndTime('isha', t, place)), key).toBe(ms(page.endTime));
      if (now < t.fajr)
        expect(ms(page.finalEndTime), key).toBe(ms(phase.best ? night.end : phase.end));
    });
  });
});

describe("far north: still Maghrib before last night's ʿIshāʾ", () => {
  it("London, June, 18°: between civil midnight and Fajr it is Maghrib, next ʿIshāʾ at last night's real time", async () => {
    await loadZoneLookup();
    store.setItem('bustandeen_calc_method', 'MuslimWorldLeague');
    const [lat, lng] = PLACES.london!;
    const place = { latitude: lat, longitude: lng };
    const now = wall(lat, lng, '2026-06-22', '00:30');
    const t = calcPrayerTimes(lat, lng, now);
    const lastNight = calcPrayerTimesForDay(lat, lng, '2026-06-21').isha;
    expect(now < lastNight).toBe(true);
    const w = getMandatoryWidget(t, now, place);
    expect([w.currentMandatory, w.nextMandatory]).toEqual(['maghrib', 'isha']);
    expect(w.nextMandatoryTime).toEqual(lastNight);
    expect(w.currentMandatoryEnd).toEqual(lastNight);
    const c = getCurrentAndNextPrayer(t, now, place);
    expect([c.current, c.next, c.nextTime]).toEqual(['maghrib', 'isha', lastNight]);
  });
});
