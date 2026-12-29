import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrayerId } from '../hooks/useSalatLog.js';
import {
  FARD_RAKAT,
  JAM_PAIRS,
  MUSAFIR_DUAS,
  MUSAFIR_HISTORY_KEY,
  MUSAFIR_KEY,
  MUSAFIR_RULINGS,
  PRAYER_ORDER,
  QASR_DISTANCE_KM,
  SCHOOLS,
  defaultSchool,
  arriveMusafir,
  deleteMusafirJourney,
  departMusafir,
  discardMusafir,
  dismissTravelHint,
  distanceKm,
  endMusafir,
  getDuasSaid,
  getMusafir,
  getMusafirHistory,
  getTravelKazaRule,
  isQasrPrayer,
  jamAllowed,
  isTravellerNow,
  jamPartner,
  journeyDay,
  musafirAppliesOn,
  musafirAppliesTo,
  openStay,
  pastJourneyOf,
  placeChangedOnJourney,
  restoreHomePlace,
  resumeMusafir,
  savePastJourney,
  schoolMeta,
  setDuasSaid,
  setTravelKazaRule,
  startMusafir,
  staysAsResident,
  suggestMoment,
  suggestStartAfter,
  travelKazaRakat,
  travelRakat,
  updateMusafir,
  wasLiveTravelPrayer,
  wasTravelPrayer,
  type JourneyDraft,
  type MusafirState,
  type PastJourney,
} from './musafir.js';
import { addDaysYmd, setAsrMadhab, calcPrayerTimes } from '@bustandeen/core';
import { MemoryStorage } from '../test/memoryStorage.js';
import { clearPlace } from '../components/settings/savedPlace.js';

// Audit T2.1. The rules musafir.ts encodes (sources are in the file):
// - Qaṣr: Ẓuhr, ʿAṣr, ʿIshāʾ become 2 rakʿahs; Fajr (2) and Maghrib (3) never change.
// - Jamʿ pairs are Ẓuhr+ʿAṣr and Maghrib+ʿIshāʾ; the majority allow it, the
//   Ḥanafī school does not (outside Ḥajj).
// - Travel rulings apply from the prayer after the last one prayed at home,
//   through the last prayer prayed on the road on the day of return.
// - A missed travel prayer made up while still travelling: 2. Back home: 2
//   (Ḥanafī/Mālikī) or 4 (later Shāfiʿī/Ḥanbalī), the user's choice.
// - Residency: an intended stay of 4+ days (majority) or 15+ days (Ḥanafī).

const DHAKA = { latitude: 23.81, longitude: 90.41, name: 'Dhaka' };

let store: MemoryStorage;
let events: string[];
beforeEach(() => {
  store = new MemoryStorage();
  events = [];
  vi.stubGlobal('localStorage', store);
  const target = new EventTarget();
  target.addEventListener('bustandeen-musafir-change', (e) => events.push(e.type));
  vi.stubGlobal('window', target);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const journey = (over: Partial<MusafirState> = {}): MusafirState => ({
  active: true,
  startedAt: '2026-03-10',
  school: 'majority',
  ...over,
});

describe('journey state', () => {
  it('is null when nothing is stored', () => {
    expect(getMusafir()).toBeNull();
  });

  it.each([
    ['not JSON', '{nope'],
    ['inactive', JSON.stringify({ active: false, startedAt: '2026-03-10' })],
    ['bad date', JSON.stringify({ active: true, startedAt: '10/03/2026' })],
    ['null', 'null'],
  ])('is null when the record is %s', (_l, raw) => {
    store.setItem(MUSAFIR_KEY, raw);
    expect(getMusafir()).toBeNull();
  });

  it('sanitises a hand-edited record', () => {
    store.setItem(
      MUSAFIR_KEY,
      JSON.stringify({
        active: true,
        startedAt: '2026-03-10',
        startAfter: 'tahajjud',
        destination: 'x'.repeat(100),
        plannedStay: 999.6,
        school: 'zahiri',
      })
    );
    expect(getMusafir()).toEqual({
      active: true,
      startedAt: '2026-03-10',
      startAfter: undefined,
      destination: 'x'.repeat(60),
      plannedStay: 365,
      school: 'majority',
    });
  });

  it('drops a negative stay and an empty destination', () => {
    store.setItem(
      MUSAFIR_KEY,
      JSON.stringify({ active: true, startedAt: '2026-03-10', plannedStay: -2, destination: '' })
    );
    expect(getMusafir()).toMatchObject({ plannedStay: undefined, destination: undefined });
  });

  it('startMusafir writes the journey and notifies listeners', () => {
    startMusafir({
      today: '2026-03-12',
      startAfter: 'dhuhr',
      destination: '  Chattogram  ',
      plannedStay: 3,
      school: 'hanafi',
    });
    expect(getMusafir()).toEqual({
      active: true,
      startedAt: '2026-03-12',
      startAfter: 'dhuhr',
      destination: 'Chattogram',
      plannedStay: 3,
      school: 'hanafi',
    });
    expect(events).toEqual(['bustandeen-musafir-change']);
  });

  it('startMusafir accepts an earlier start (logged after the fact) but never a future one', () => {
    startMusafir({ today: '2026-03-12', startedAt: '2026-03-09', school: 'majority' });
    expect(getMusafir()!.startedAt).toBe('2026-03-09');
    startMusafir({ today: '2026-03-12', startedAt: '2026-03-20', school: 'majority' });
    expect(getMusafir()!.startedAt).toBe('2026-03-12');
  });

  it('updateMusafir patches an active journey and ignores no journey', () => {
    updateMusafir({ destination: 'Sylhet' });
    expect(getMusafir()).toBeNull();
    startMusafir({ today: '2026-03-12', school: 'majority' });
    updateMusafir({ destination: 'Sylhet', plannedStay: 5 });
    expect(getMusafir()).toMatchObject({ destination: 'Sylhet', plannedStay: 5 });
  });

  it('endMusafir files the journey, keeps an inactive record for sync, and returns the trip', () => {
    expect(endMusafir('2026-03-15')).toBeNull();
    startMusafir({
      today: '2026-03-12',
      startAfter: 'fajr',
      destination: 'Sylhet',
      school: 'majority',
    });
    const trip = endMusafir('2026-03-15');
    expect(trip).toEqual({
      from: '2026-03-12',
      to: '2026-03-15',
      destination: 'Sylhet',
      days: 4,
      startAfter: 'fajr',
      endAfter: undefined, // no saved location: the whole return day counts
      school: 'majority',
    });
    expect(getMusafir()).toBeNull();
    expect(JSON.parse(store.getItem(MUSAFIR_KEY)!)).toEqual({ active: false });
    expect(getMusafirHistory()).toEqual([trip]);
  });

  // The limit was 12, which lost journeys (and with them which missed prayers were travel
  // prayers) after a few months of weekly trips. The bound is now the synced setting's size.
  it('keeps as many past journeys as one synced setting can hold, newest first', () => {
    for (let i = 0; i < 80; i++) {
      const d = addDaysYmd('2026-01-01', i);
      startMusafir({ today: d, school: 'majority', destination: 'কক্সবাজার সমুদ্র সৈকত' });
      endMusafir(d);
    }
    const history = getMusafirHistory();
    expect(history.length).toBeGreaterThan(20);
    expect(history[0]!.from).toBe(addDaysYmd('2026-01-01', 79));
    // backend putPrefsSchema refuses a value over 4000, and every other setting sent with it.
    expect(store.getItem(MUSAFIR_HISTORY_KEY)!.length).toBeLessThan(4000);
  });

  it('deleteMusafirJourney removes one entry and ignores bad indexes', () => {
    const h: PastJourney[] = [
      { from: '2026-02-01', to: '2026-02-03', days: 3 },
      { from: '2026-01-01', to: '2026-01-02', days: 2 },
    ];
    store.setItem(MUSAFIR_HISTORY_KEY, JSON.stringify(h));
    deleteMusafirJourney(5);
    deleteMusafirJourney(-1);
    expect(getMusafirHistory()).toHaveLength(2);
    deleteMusafirJourney(0);
    expect(getMusafirHistory().map((j) => j.from)).toEqual(['2026-01-01']);
    expect(events).toEqual(['bustandeen-musafir-change']);
  });

  it('getMusafirHistory drops malformed entries and unknown prayer ids', () => {
    store.setItem(
      MUSAFIR_HISTORY_KEY,
      JSON.stringify([
        { from: '2026-02-01', to: '2026-02-03', days: 3, startAfter: 'witr', endAfter: 'asr' },
        { from: 'yesterday', to: '2026-02-03', days: 1 },
        null,
      ])
    );
    expect(getMusafirHistory()).toEqual([
      { from: '2026-02-01', to: '2026-02-03', days: 3, startAfter: undefined, endAfter: 'asr' },
    ]);
  });

  it.each([
    ['not an array', JSON.stringify({ from: '2026-02-01' })],
    ['not JSON', '[oops'],
  ])('getMusafirHistory is empty when storage holds %s', (_l, raw) => {
    store.setItem(MUSAFIR_HISTORY_KEY, raw);
    expect(getMusafirHistory()).toEqual([]);
  });

  it('survives blocked storage', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(getMusafir()).toBeNull();
    expect(() => startMusafir({ today: '2026-03-12', school: 'majority' })).not.toThrow();
    expect(getTravelKazaRule()).toBe('short');
    expect(() => setTravelKazaRule('full')).not.toThrow();
    expect(() => dismissTravelHint('2026-03-12')).not.toThrow();
    expect(() => setDuasSaid('2026-03-12', ['riding'])).not.toThrow();
    expect(getDuasSaid('2026-03-12')).toEqual([]);
  });
});

describe('journeyDay', () => {
  it.each([
    ['2026-03-10', 1],
    ['2026-03-11', 2],
    ['2026-03-31', 22],
    ['2026-04-01', 23],
    ['2026-03-09', 1], // clock skew: never below Day 1
  ])('on %s is Day %i', (today, day) => {
    expect(journeyDay(journey(), today)).toBe(day);
  });

  it('counts across a leap day', () => {
    expect(journeyDay(journey({ startedAt: '2028-02-28' }), '2028-03-01')).toBe(3);
  });
});

describe('which prayers are travel prayers', () => {
  const s = journey({ startedAt: '2026-03-10', startAfter: 'dhuhr' });

  it.each<[string, PrayerId, boolean]>([
    ['2026-03-09', 'isha', false], // before the journey
    ['2026-03-10', 'fajr', false], // prayed at home before leaving
    ['2026-03-10', 'dhuhr', false], // the last one at home
    ['2026-03-10', 'asr', true],
    ['2026-03-10', 'maghrib', true],
    ['2026-03-10', 'isha', true],
    ['2026-03-11', 'fajr', true], // every prayer after the start day
    ['2026-03-20', 'dhuhr', true],
  ])('%s %s → %s', (date, prayer, expected) => {
    expect(musafirAppliesTo(s, date, prayer)).toBe(expected);
  });

  it('without startAfter the whole start day is travel', () => {
    for (const p of PRAYER_ORDER) expect(musafirAppliesTo(journey(), '2026-03-10', p)).toBe(true);
  });

  it('no journey, no travel prayers', () => {
    expect(musafirAppliesTo(null, '2026-03-10', 'dhuhr')).toBe(false);
    expect(musafirAppliesTo({ ...s, active: false }, '2026-03-11', 'dhuhr')).toBe(false);
  });

  it('musafirAppliesOn: any travel prayer that day', () => {
    expect(musafirAppliesOn(s, '2026-03-09')).toBe(false);
    expect(musafirAppliesOn(s, '2026-03-10')).toBe(true);
    expect(musafirAppliesOn(journey({ startAfter: 'isha' }), '2026-03-10')).toBe(false);
    expect(musafirAppliesOn(null, '2026-03-10')).toBe(false);
  });
});

describe('wasTravelPrayer (recognising a travel kaza)', () => {
  const past: PastJourney[] = [
    { from: '2026-02-01', to: '2026-02-04', days: 4, startAfter: 'asr', endAfter: 'dhuhr' },
    { from: '2026-01-10', to: '2026-01-11', days: 2 }, // older record, no prayer bounds
  ];

  it.each<[string, PrayerId, boolean]>([
    ['2026-01-31', 'isha', false],
    ['2026-02-01', 'asr', false], // last prayer at home
    ['2026-02-01', 'maghrib', true],
    ['2026-02-02', 'fajr', true],
    ['2026-02-04', 'dhuhr', true], // last prayer on the road
    ['2026-02-04', 'asr', false], // home again
    ['2026-02-05', 'fajr', false],
    ['2026-01-10', 'fajr', true], // whole day counts without bounds
    ['2026-01-11', 'isha', true],
  ])('%s %s → %s', (date, prayer, expected) => {
    expect(wasTravelPrayer(null, past, date, prayer)).toBe(expected);
  });

  it('also counts the current journey', () => {
    expect(wasTravelPrayer(journey(), [], '2026-03-11', 'asr')).toBe(true);
    expect(wasTravelPrayer(journey(), [], '2026-03-09', 'asr')).toBe(false);
  });
});

describe("rak'ahs", () => {
  it.each<[PrayerId, number, number]>([
    ['fajr', 2, 2],
    ['dhuhr', 4, 2],
    ['asr', 4, 2],
    ['maghrib', 3, 3],
    ['isha', 4, 2],
  ])('%s: %i at home, %i on a journey', (p, home, travel) => {
    expect(FARD_RAKAT[p]).toBe(home);
    expect(travelRakat(p)).toBe(travel);
    expect(isQasrPrayer(p)).toBe(home === 4);
  });

  it.each<[PrayerId, boolean, 'short' | 'full', number]>([
    ['dhuhr', true, 'short', 2],
    ['dhuhr', true, 'full', 2], // still travelling: everyone agrees on 2
    ['dhuhr', false, 'short', 2], // Ḥanafī / Mālikī
    ['dhuhr', false, 'full', 4], // later Shāfiʿī / Ḥanbalī
    ['isha', false, 'full', 4],
    ['fajr', false, 'full', 2], // never shortened, so never changes
    ['maghrib', true, 'short', 3],
  ])('travel kaza of %s (travelling=%s, rule=%s) → %i', (p, travelling, rule, n) => {
    expect(travelKazaRakat(p, travelling, rule)).toBe(n);
  });

  it('the kaza rule defaults to short and round-trips', () => {
    expect(getTravelKazaRule()).toBe('short');
    setTravelKazaRule('full');
    expect(getTravelKazaRule()).toBe('full');
    expect(events).toContain('bustandeen-musafir-change');
    setTravelKazaRule('short');
    expect(getTravelKazaRule()).toBe('short');
  });
});

describe('jamʿ (joining)', () => {
  it('pairs Ẓuhr+ʿAṣr and Maghrib+ʿIshāʾ; Fajr is never joined', () => {
    expect(JAM_PAIRS).toEqual([
      { first: 'dhuhr', second: 'asr' },
      { first: 'maghrib', second: 'isha' },
    ]);
    expect(jamPartner('dhuhr')).toBe('asr');
    expect(jamPartner('asr')).toBe('dhuhr');
    expect(jamPartner('maghrib')).toBe('isha');
    expect(jamPartner('isha')).toBe('maghrib');
    expect(jamPartner('fajr')).toBeNull();
  });

  it('is allowed for the majority, not the Ḥanafī school', () => {
    expect(jamAllowed('majority')).toBe(true);
    expect(jamAllowed('hanafi')).toBe(false);
  });
});

describe('madhab thresholds', () => {
  it.each<['majority' | 'hanafi', number, number]>([
    ['majority', 4, 80],
    ['hanafi', 15, 77],
  ])('%s: resident after %i days, qaṣr from %i km', (school, days, km) => {
    expect(schoolMeta(school).residentAfterDays).toBe(days);
    expect(QASR_DISTANCE_KM[school]).toBe(km);
  });

  it.each<['majority' | 'hanafi', number | undefined, boolean]>([
    ['majority', undefined, false],
    ['majority', 3, false],
    ['majority', 4, true],
    ['hanafi', 14, false],
    ['hanafi', 15, true],
  ])('%s with a %s-day stay: resident=%s', (school, stay, resident) => {
    expect(staysAsResident(journey({ school, plannedStay: stay }))).toBe(resident);
  });

  it('schoolMeta falls back to the majority entry', () => {
    expect(schoolMeta('zahiri' as 'majority').id).toBe('majority');
    expect(SCHOOLS.map((s) => s.id)).toEqual(['majority', 'hanafi']);
  });

  it('defaultSchool follows the ʿAṣr madhab chosen in Prayer Tracker settings', () => {
    setAsrMadhab('hanafi');
    expect(defaultSchool()).toBe('hanafi');
    setAsrMadhab('standard');
    expect(defaultSchool()).toBe('majority');
  });
});

describe('distanceKm', () => {
  it.each([
    ['the same point', DHAKA, DHAKA, 0, 0.001],
    ['Dhaka → Chattogram', DHAKA, { latitude: 22.3569, longitude: 91.7832 }, 214, 5],
    [
      'Makkah → Madinah',
      { latitude: 21.4225, longitude: 39.8262 },
      { latitude: 24.4672, longitude: 39.6111 },
      339,
      5,
    ],
  ])('%s ≈ %i km', (_l, a, b, km, tol) => {
    expect(Math.abs(distanceKm(a, b) - km)).toBeLessThanOrEqual(tol);
  });

  it('is symmetric', () => {
    const b = { latitude: 22.3569, longitude: 91.7832 };
    expect(distanceKm(DHAKA, b)).toBeCloseTo(distanceKm(b, DHAKA), 9);
  });
});

describe('suggestStartAfter', () => {
  it('is undefined without a location or with a corrupt one', () => {
    expect(suggestStartAfter('2026-03-12')).toBeUndefined();
    store.setItem('bustandeen_location', '{bad');
    expect(suggestStartAfter('2026-03-12')).toBeUndefined();
  });

  it('treats the running prayer as a travel prayer: the journey starts after the one before it', () => {
    store.setItem('bustandeen_location', JSON.stringify(DHAKA));
    const t = calcPrayerTimes(DHAKA.latitude, DHAKA.longitude, new Date('2026-03-12T12:00:00'));
    const after = (d: Date) => new Date(d.getTime() + 60_000);
    // Only Fajr has begun: the whole day is still ahead, no suggestion.
    expect(suggestStartAfter('2026-03-12', after(t.fajr))).toBeUndefined();
    // ʿAṣr is running (not prayed yet), so Ẓuhr was the last prayer at home.
    expect(suggestStartAfter('2026-03-12', after(t.asr))).toBe('dhuhr');
    expect(suggestStartAfter('2026-03-12', after(t.dhuhr))).toBe('fajr');
    expect(suggestStartAfter('2026-03-12', after(t.isha))).toBe('maghrib');
  });

  it('endMusafir records the last travel prayer when a location is saved', () => {
    store.setItem('bustandeen_location', JSON.stringify(DHAKA));
    startMusafir({ today: '2026-03-12', school: 'majority' });
    const t = calcPrayerTimes(DHAKA.latitude, DHAKA.longitude, new Date('2026-03-15T12:00:00'));
    vi.useFakeTimers();
    vi.setSystemTime(new Date(t.maghrib.getTime() + 60_000));
    // Home during Maghrib: ʿAṣr was the last prayer on the road.
    expect(endMusafir('2026-03-15')?.endAfter).toBe('asr');
    vi.useRealTimers();
  });
});

describe("du'a checklist", () => {
  it('remembers the ids for today only', () => {
    setDuasSaid('2026-03-12', ['riding', 'stopping']);
    expect(getDuasSaid('2026-03-12')).toEqual(['riding', 'stopping']);
    expect(getDuasSaid('2026-03-13')).toEqual([]);
  });

  it('ignores corrupt or non-string entries', () => {
    store.setItem(
      'bustandeen_musafir_duas_said',
      JSON.stringify({ date: '2026-03-12', ids: [1, 'riding'] })
    );
    expect(getDuasSaid('2026-03-12')).toEqual(['riding']);
    store.setItem('bustandeen_musafir_duas_said', '{bad');
    expect(getDuasSaid('2026-03-12')).toEqual([]);
  });

  it('dismissing the travel hint stores the day', () => {
    dismissTravelHint('2026-03-12');
    expect(store.getItem('bustandeen_musafir_hint_dismissed')).toBe('2026-03-12');
  });
});

describe('content integrity', () => {
  const evidence = /^https:\/\/(quran\.com|sunnah\.com)\//;

  it("every du'a has Arabic, a Bangla meaning and a quran.com / sunnah.com source", () => {
    const ids = new Set<string>();
    for (const d of MUSAFIR_DUAS) {
      expect(ids.has(d.id), d.id).toBe(false);
      ids.add(d.id);
      expect(d.arabic, d.id).toMatch(/[؀-ۿ]/);
      expect(d.meaningBn, d.id).toMatch(/[ঀ-৿]/);
      expect(d.url, d.id).toMatch(evidence);
      expect(d.grade, d.id).toBeTruthy();
    }
  });

  it('every ruling has Bangla text and graded evidence', () => {
    for (const r of MUSAFIR_RULINGS) {
      expect(r.titleBn, r.id).toMatch(/[ঀ-৿]/);
      expect(r.points.length, r.id).toBeGreaterThan(0);
      for (const p of r.points) expect(p.bn, r.id).toMatch(/[ঀ-৿]/);
      for (const ref of r.refs) {
        expect(ref.url, r.id).toMatch(evidence);
        expect(ref.grade, r.id).toBeTruthy();
      }
    }
  });
});

/** The travel prayers of a range of days, as "12 dhuhr". */
const travelPrayers = (from: string, days: number): string[] =>
  Array.from({ length: days }, (_, i) => addDaysYmd(from, i)).flatMap((d) =>
    PRAYER_ORDER.filter((p) => wasTravelPrayer(getMusafir(), getMusafirHistory(), d, p)).map(
      (p) => `${d.slice(8)} ${p}`
    )
  );

describe('a stay as a resident (SCHOOLS.residentAfterDays: 4+ majority, 15+ Ḥanafī)', () => {
  const start = (plannedStay: number, school: 'majority' | 'hanafi' = 'hanafi') =>
    startMusafir({ today: '2026-03-10', startAfter: 'fajr', plannedStay, school });

  it('is full from the prayer after arrival, and travel again after leaving', () => {
    start(20);
    arriveMusafir({ date: '2026-03-11', last: 'dhuhr' });
    expect(openStay(getMusafir())).toEqual({ from: '2026-03-11', after: 'dhuhr' });
    expect(isTravellerNow(getMusafir())).toBe(false);
    expect(travelPrayers('2026-03-10', 5)).toEqual([
      ...['10 dhuhr', '10 asr', '10 maghrib', '10 isha'],
      ...['11 fajr', '11 dhuhr'],
    ]);
    departMusafir({ date: '2026-03-13', last: 'maghrib' });
    expect(isTravellerNow(getMusafir())).toBe(true);
    expect(travelPrayers('2026-03-12', 3)).toEqual([
      '13 isha',
      ...['14 fajr', '14 dhuhr', '14 asr', '14 maghrib', '14 isha'],
    ]);
    // The old length says nothing about the road ahead.
    expect(staysAsResident(getMusafir()!)).toBe(false);
  });

  it('there before Fajr, and gone before Fajr: whole days', () => {
    start(20);
    arriveMusafir({ date: '2026-03-12' });
    departMusafir({ date: '2026-03-14' });
    const days = travelPrayers('2026-03-11', 4).map((x) => x.slice(0, 2));
    expect([...new Set(days)]).toEqual(['11', '14']);
  });

  it.each([
    ['hanafi', 14, true],
    ['hanafi', 15, false],
    ['majority', 3, true],
    ['majority', 4, false],
  ] as const)('%s, %i days: still a traveller after arriving = %s', (school, days, traveller) => {
    start(days, school);
    arriveMusafir({ date: '2026-03-11' });
    expect(isTravellerNow(getMusafir())).toBe(traveller);
    expect(musafirAppliesTo(getMusafir(), '2026-03-12', 'dhuhr')).toBe(traveller);
  });

  it('a corrected length or view changes the open stay, never a finished one', () => {
    start(10, 'majority');
    arriveMusafir({ date: '2026-03-11' });
    updateMusafir({ school: 'hanafi' }); // 10 days: a traveller in this view
    expect(musafirAppliesTo(getMusafir(), '2026-03-12', 'dhuhr')).toBe(true);
    updateMusafir({ school: 'majority' });
    departMusafir({ date: '2026-03-14' });
    updateMusafir({ school: 'hanafi' });
    expect(musafirAppliesTo(getMusafir(), '2026-03-12', 'dhuhr')).toBe(false);
  });

  it('is filed with the journey, two stays included', () => {
    start(20);
    arriveMusafir({ date: '2026-03-11' });
    departMusafir({ date: '2026-03-13' });
    updateMusafir({ plannedStay: 16 });
    arriveMusafir({ date: '2026-03-14' });
    const during = travelPrayers('2026-03-10', 8);
    const trip = endMusafir('2026-03-17', { date: '2026-03-17', last: 'dhuhr' });
    expect(trip?.stays).toHaveLength(2);
    expect(travelPrayers('2026-03-10', 8)).toEqual(during);
  });

  it('leaving before any prayer there leaves no stay; arriving is never before setting out', () => {
    start(20);
    arriveMusafir({ date: '2026-03-01' });
    expect(openStay(getMusafir())).toEqual({ from: '2026-03-10', after: 'fajr' });
    departMusafir({ date: '2026-03-10', last: 'fajr' });
    expect(getMusafir()?.stays).toBeUndefined();
    arriveMusafir({ date: '2026-03-12' }); // plannedStay is 0 now: no resident
    expect(openStay(getMusafir())).toBeNull();
    departMusafir({ date: '2026-03-13' });
    expect(getMusafir()?.stays).toEqual([{ from: '2026-03-12' }]);
  });

  it('ignores broken stays from storage and does nothing without a journey', () => {
    arriveMusafir({ date: '2026-03-12' });
    departMusafir({ date: '2026-03-12' });
    expect(getMusafir()).toBeNull();
    store.setItem(
      MUSAFIR_KEY,
      JSON.stringify({
        active: true,
        startedAt: '2026-03-10',
        school: 'hanafi',
        stays: [
          null,
          3,
          { from: 'x' },
          { from: '2026-03-11', to: 5 },
          { from: '2026-03-12', after: 'z' },
        ],
      })
    );
    expect(getMusafir()!.stays).toEqual([{ from: '2026-03-12' }]);
  });
});

describe('ending a journey at the right prayer', () => {
  const at = (iso: string) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(iso));
  };
  beforeEach(() => store.setItem('bustandeen_location', JSON.stringify(DHAKA)));
  afterEach(() => vi.useRealTimers());

  it('home during Fajr: no prayer of the return day is a travel prayer', () => {
    startMusafir({ today: '2026-03-12', school: 'majority' });
    at('2026-03-15T05:10:00+06:00'); // Fajr has begun, the sun is not up
    expect(endMusafir('2026-03-15')).toMatchObject({ to: '2026-03-14', endAfter: 'isha', days: 3 });
    expect(travelPrayers('2026-03-14', 2)).toHaveLength(5);
  });

  it('home in the forenoon: Fajr was on the road, Ẓuhr is not', () => {
    startMusafir({ today: '2026-03-12', school: 'majority' });
    at('2026-03-15T10:00:00+06:00');
    endMusafir('2026-03-15');
    expect(travelPrayers('2026-03-15', 1)).toEqual(['15 fajr']);
    expect(suggestStartAfter('2026-03-15')).toBe('fajr'); // and setting out: Fajr was at home
  });

  it('a prayer already prayed is behind: joined ʿAṣr too', () => {
    at('2026-03-15T13:00:00+06:00'); // Ẓuhr is running
    const done =
      (...ids: PrayerId[]) =>
      (p: PrayerId) =>
        ids.includes(p);
    const now = () => new Date();
    expect(suggestMoment('2026-03-15', now())?.last).toBe('fajr');
    expect(suggestMoment('2026-03-15', now(), done('dhuhr'))?.last).toBe('dhuhr');
    expect(suggestMoment('2026-03-15', now(), done('dhuhr', 'asr'))?.last).toBe('asr');
  });

  it('can be set to the day it really ended', () => {
    startMusafir({ today: '2026-03-01', school: 'majority' });
    endMusafir('2026-03-15', { date: '2026-03-03', last: 'asr' });
    expect(getMusafirHistory()[0]).toMatchObject({ to: '2026-03-03', endAfter: 'asr', days: 3 });
    expect(travelPrayers('2026-03-03', 5)).toEqual(['03 fajr', '03 dhuhr', '03 asr']);
  });

  it('on and off again before any prayer files nothing; so does a discarded journey', () => {
    at('2026-03-15T13:00:00+06:00');
    startMusafir({ today: '2026-03-15', startAfter: 'fajr', school: 'majority' });
    expect(endMusafir('2026-03-15')).toBeNull();
    startMusafir({ today: '2026-03-12', school: 'majority' });
    discardMusafir();
    expect(getMusafir()).toBeNull();
    expect(getMusafirHistory()).toEqual([]);
  });

  it('left after ʿIshāʾ: the journey begins with the next Fajr', () => {
    startMusafir({ today: '2026-03-12', startAfter: 'isha', school: 'majority' });
    expect(travelPrayers('2026-03-12', 2)[0]).toBe('13 fajr');
  });

  it('an ending taken back restores the journey and its place in the history', () => {
    startMusafir({ today: '2026-03-12', destination: 'Sylhet', school: 'majority' });
    const before = getMusafir()!;
    const trip = endMusafir('2026-03-15', { date: '2026-03-15', last: 'asr' });
    resumeMusafir(before, trip);
    expect(getMusafir()).toEqual(before);
    expect(getMusafirHistory()).toEqual([]);
  });
});

describe('journeys saved before v5.249.0', () => {
  it('keep exactly the travel prayers they had', () => {
    store.setItem(
      MUSAFIR_HISTORY_KEY,
      JSON.stringify([
        { from: '2026-02-01', to: '2026-02-02', days: 2, startAfter: 'asr', endAfter: 'fajr' },
        { from: '2026-01-10', to: '2026-01-10', days: 1 },
      ])
    );
    store.setItem(
      MUSAFIR_KEY,
      JSON.stringify({ active: true, startedAt: '2026-03-10', plannedStay: 20, school: 'hanafi' })
    );
    expect(travelPrayers('2026-02-01', 3)).toEqual(['01 maghrib', '01 isha', '02 fajr']);
    expect(travelPrayers('2026-01-09', 3)).toHaveLength(5);
    // A long stay without "I've arrived" stays as it was: shortened.
    expect(travelPrayers('2026-03-10', 30)).toHaveLength(150);
    expect(pastJourneyOf(getMusafirHistory(), '2026-02-01', 'isha')?.school).toBeUndefined();
  });
});

describe('the place the journey began from', () => {
  const SYLHET = { latitude: 24.8949, longitude: 91.8687, name: 'Sylhet' };
  it('is offered back only when prayer times follow another place', () => {
    store.setItem('bustandeen_location', JSON.stringify(DHAKA));
    startMusafir({ today: '2026-03-12', school: 'majority' });
    expect(placeChangedOnJourney()).toBeNull();
    store.setItem('bustandeen_location', JSON.stringify(SYLHET));
    expect(placeChangedOnJourney()).toEqual({ home: DHAKA, now: SYLHET });
    restoreHomePlace();
    expect(JSON.parse(store.getItem('bustandeen_location')!)).toEqual(DHAKA);
    expect(placeChangedOnJourney()).toBeNull();
  });
});

describe('the copy of the place a journey began from', () => {
  const HOME = 'bustandeen_musafir_home_place';
  const SYLHET = { latitude: 24.8949, longitude: 91.8687, name: 'Sylhet' };
  const begin = () => {
    store.setItem('bustandeen_location', JSON.stringify(DHAKA));
    startMusafir({ today: '2026-06-10', startAfter: 'fajr', school: 'majority' });
    expect(store.getItem(HOME)).not.toBeNull();
  };

  it('goes when the journey ends and prayer times never moved', () => {
    begin();
    const before = getMusafir()!;
    const trip = endMusafir('2026-06-12', { date: '2026-06-12', last: 'asr' });
    expect(trip).not.toBeNull();
    expect(store.getItem(HOME)).toBeNull();
    resumeMusafir(before, trip); // the journey goes on: remembered again
    expect(store.getItem(HOME)).toBe(JSON.stringify(DHAKA));
    discardMusafir();
    expect(store.getItem(HOME)).toBeNull();
  });

  it('stays after the journey only while there is a place to set back', () => {
    begin();
    store.setItem('bustandeen_location', JSON.stringify(SYLHET));
    endMusafir('2026-06-12', { date: '2026-06-12', last: 'asr' });
    expect(placeChangedOnJourney()?.home.name).toBe('Dhaka');
  });

  it('is removed when the saved location is cleared', () => {
    begin();
    clearPlace();
    expect(store.getItem('bustandeen_location')).toBeNull();
    expect(store.getItem(HOME)).toBeNull();
  });
});

describe('adding or changing a past journey', () => {
  const TODAY = '2026-06-30';
  const draft = (over: Partial<JourneyDraft> = {}): JourneyDraft => ({
    start: { date: '2026-06-10', last: 'dhuhr' },
    end: { date: '2026-06-12', last: 'asr' },
    destination: ' Sylhet ',
    school: 'majority',
    stays: [],
    ...over,
  });
  const travel = (date: string, p: PrayerId) =>
    wasTravelPrayer(getMusafir(), getMusafirHistory(), date, p);

  it('files it, and exactly its prayers are travel prayers', () => {
    expect(savePastJourney(draft(), TODAY)).toBeNull();
    expect(getMusafirHistory()[0]).toMatchObject({
      from: '2026-06-10',
      to: '2026-06-12',
      destination: 'Sylhet',
      days: 3,
      startAfter: 'dhuhr',
      endAfter: 'asr',
    });
    expect(travel('2026-06-10', 'dhuhr')).toBe(false);
    expect(travel('2026-06-10', 'asr')).toBe(true);
    expect(travel('2026-06-12', 'asr')).toBe(true);
    expect(travel('2026-06-12', 'maghrib')).toBe(false);
  });

  it('days added by hand were never live, so automatic marks on them stay as they were', () => {
    savePastJourney(draft(), TODAY);
    expect(wasLiveTravelPrayer(getMusafirHistory(), '2026-06-11', 'dhuhr')).toBe(false);
  });

  it('a journey that was on keeps its own days live when it is made longer', () => {
    startMusafir({ today: '2026-06-10', startAfter: 'dhuhr', school: 'majority' });
    const trip = endMusafir('2026-06-12', { date: '2026-06-12', last: 'asr' })!;
    expect(wasLiveTravelPrayer(getMusafirHistory(), '2026-06-11', 'dhuhr')).toBe(true);
    expect(savePastJourney(draft({ end: { date: '2026-06-14', last: 'fajr' } }), TODAY, trip)).toBe(
      null
    );
    expect(getMusafirHistory()).toHaveLength(1);
    expect(travel('2026-06-13', 'dhuhr')).toBe(true);
    expect(wasLiveTravelPrayer(getMusafirHistory(), '2026-06-11', 'dhuhr')).toBe(true);
    expect(wasLiveTravelPrayer(getMusafirHistory(), '2026-06-13', 'dhuhr')).toBe(false);
    // Changed again: still the days it was really on.
    savePastJourney(draft(), TODAY, getMusafirHistory()[0]);
    expect(wasLiveTravelPrayer(getMusafirHistory(), '2026-06-11', 'dhuhr')).toBe(true);
  });

  it('only the name changed: nothing else does', () => {
    startMusafir({ today: '2026-06-10', startAfter: 'dhuhr', school: 'majority' });
    const trip = endMusafir('2026-06-12', { date: '2026-06-12', last: 'asr' })!;
    savePastJourney(draft({ destination: 'Bogura' }), TODAY, trip);
    expect(getMusafirHistory()).toEqual([{ ...trip, destination: 'Bogura' }]);
  });

  it('home before Fajr: the last travel prayer was the evening before', () => {
    savePastJourney(draft({ end: { date: '2026-06-12' } }), TODAY);
    expect(travel('2026-06-11', 'isha')).toBe(true);
    expect(travel('2026-06-12', 'fajr')).toBe(false);
  });

  it('a stay as a resident has full prayers', () => {
    const stays = [
      { from: '2026-06-11', after: 'fajr', to: '2026-06-17', toAfter: 'fajr' },
    ] as const;
    const end = { date: '2026-06-18', last: 'asr' } as const;
    expect(savePastJourney(draft({ end, stays: [...stays] }), TODAY)).toBeNull();
    expect(travel('2026-06-11', 'fajr')).toBe(true);
    expect(travel('2026-06-14', 'dhuhr')).toBe(false);
    expect(travel('2026-06-17', 'dhuhr')).toBe(true);
  });

  it('refuses what cannot be, and saves nothing', () => {
    const bad = (over: Partial<JourneyDraft>) => savePastJourney(draft(over), TODAY);
    expect(bad({ start: { date: '' } })).toBe('date');
    expect(bad({ start: { date: '2026-02-31' } })).toBe('date');
    expect(bad({ end: { date: '2026-07-01', last: 'fajr' } })).toBe('future');
    expect(bad({ end: { date: '2026-06-09', last: 'isha' } })).toBe('order');
    expect(bad({ end: { date: '2026-06-10', last: 'dhuhr' } })).toBe('order');
    expect(bad({ stays: [{ from: '2026-06-11', to: '2026-06-13', toAfter: 'fajr' }] })).toBe(
      'stay'
    );
    expect(bad({ stays: [{ from: '2026-06-11', to: '2026-06-11' }] })).toBe('stay');
    expect(getMusafirHistory()).toEqual([]);
  });

  it('journeys may touch but not overlap, the one going on included', () => {
    savePastJourney(draft(), TODAY);
    const next = (last: PrayerId) =>
      draft({ start: { date: '2026-06-12', last }, end: { date: '2026-06-20', last: 'isha' } });
    expect(savePastJourney(next('dhuhr'), TODAY)).toBe('overlap');
    expect(savePastJourney(next('asr'), TODAY)).toBeNull();
    startMusafir({ today: '2026-06-25', startAfter: 'fajr', school: 'majority' });
    const late = (date: string) =>
      savePastJourney(
        draft({ start: { date: '2026-06-22', last: 'isha' }, end: { date, last: 'fajr' } }),
        TODAY
      );
    expect(late('2026-06-26')).toBe('overlap');
    expect(late('2026-06-25')).toBeNull();
    expect(getMusafirHistory().map((j) => j.from)).toEqual([
      '2026-06-22',
      '2026-06-12',
      '2026-06-10',
    ]);
  });

  it('a full history says so instead of dropping the oldest', () => {
    const old = Array.from({ length: 60 }, (_, i) => {
      const day = addDaysYmd('2020-01-01', i * 2);
      return { from: day, to: day, days: 1 };
    }).reverse();
    store.setItem(MUSAFIR_HISTORY_KEY, JSON.stringify(old));
    expect(savePastJourney(draft(), TODAY)).toBe('full');
    expect(getMusafirHistory()).toHaveLength(60);
  });
});
