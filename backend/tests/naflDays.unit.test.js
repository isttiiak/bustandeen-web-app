import { partsAfterTotal, partsOf, setDay } from '../src/utils/naflDays.js';

// P7-06: the nafl of a Hijri day (Maghrib to Maghrib) on rows kept by prayer date (Fajr to Fajr).
const AT = new Date('2027-02-10T06:00:00Z');
const D = '2027-02-10';
const NEXT = '2027-02-11';
const done = (types, rakat, byDay) => ({ completed: true, types, rakat, ...(byDay && { byDay }) });
const part = (day, types, rakat) => ({ day, types, rakat });
const bare = (parts) => (parts ?? []).map(({ day, types, rakat }) => ({ day, types, rakat }));
const state = (types, rakat) => ({ completed: true, types, rakat });

/** Applies a total set to a row, as salat.service updateNafl does. */
const total = (before, next, day) => {
  const byDay = partsAfterTotal(before, next, day, AT);
  return { ...next, ...(byDay.length ? { byDay } : {}) };
};

describe('setting the nafl of a Hijri day', () => {
  test('after Maghrib it is the next date, on the evening row; the day before is untouched', () => {
    const row = setDay(undefined, undefined, D, state(['duha'], 4), AT).target;
    const eve = setDay(row, undefined, NEXT, state(['witr'], 3), AT).target;
    expect(bare(eve.byDay)).toEqual([part(D, ['duha'], 4), part(NEXT, ['witr'], 3)]);
    expect(eve).toMatchObject({ completed: true, types: ['duha', 'witr'], rakat: 7 });
  });

  test('a day is the evening of one row and the daytime of the next', () => {
    const evening = done(['tarawih'], 8, [part(NEXT, ['tarawih'], 8)]);
    const r = setDay(undefined, evening, NEXT, state(['tarawih', 'duha'], 10), AT);
    expect(bare(r.target.byDay)).toEqual([part(NEXT, ['duha'], 2)]);
    expect(r.target).toMatchObject({ types: ['duha'], rakat: 2 });
    expect(r.other).toMatchObject({ types: ['tarawih'], rakat: 8 });
  });

  test("taking off the evening's kind the next morning changes the evening's row", () => {
    const evening = done(['tarawih', 'duha'], 10, [
      part(D, ['duha'], 2),
      part(NEXT, ['tarawih'], 8),
    ]);
    const morning = done(['ishraq'], 2, [part(NEXT, ['ishraq'], 2)]);
    const r = setDay(morning, evening, NEXT, state(['ishraq'], 2), AT);
    expect(r.other).toMatchObject({ types: ['duha'], rakat: 2 });
    expect(bare(r.other.byDay)).toEqual([part(D, ['duha'], 2)]);
    expect(r.target).toMatchObject({ types: ['ishraq'], rakat: 2 });
  });

  test('clearing a day leaves the other Hijri day of both rows', () => {
    const evening = done(['duha', 'witr'], 5, [part(D, ['duha'], 2), part(NEXT, ['witr'], 3)]);
    const r = setDay(undefined, evening, NEXT, { completed: false, types: [], rakat: 2 }, AT);
    expect(r.other).toMatchObject({ completed: true, types: ['duha'], rakat: 2 });
    expect(r.target).toEqual({ completed: false, types: [], rakat: 2 });
  });

  test('a kind an older client marked gets its day and is not counted twice', () => {
    const r = setDay(done(['duha', 'hajat'], 4), undefined, D, state(['duha'], 2), AT).target;
    expect(r).toMatchObject({ types: ['duha', 'hajat'], rakat: 4 });
    expect(bare(r.byDay)).toEqual([part(D, ['duha'], 2)]);
    // A bare "done" is the same mark too
    const b = setDay(done([], 2), undefined, D, state([], 2), AT).target;
    expect(b).toMatchObject({ types: [], rakat: 2 });
  });

  test('the first moment is kept when only the rakat change', () => {
    const first = new Date('2027-02-10T04:00:00Z');
    const row = setDay(undefined, undefined, D, state(['duha'], 2), first).target;
    const again = setDay(row, undefined, D, state(['duha'], 6), AT).target;
    expect(again.completedAt).toEqual(first);
    expect(again.byDay[0].completedAt).toEqual(first);
  });
});

describe('setting the total of a prayer date', () => {
  test('a kind added after Maghrib goes to the next date only', () => {
    const day = total(undefined, state(['duha'], 2), D);
    const eve = total(day, state(['duha', 'witr'], 5), NEXT);
    expect(bare(eve.byDay)).toEqual([part(D, ['duha'], 2), part(NEXT, ['witr'], 3)]);
  });

  test('an older client adds a kind with no known day: never guessed', () => {
    const day = total(undefined, state(['duha'], 2), D);
    expect(bare(total(day, state(['duha', 'witr'], 5)).byDay)).toEqual([part(D, ['duha'], 2)]);
    expect(total(undefined, state(['duha'], 2)).byDay).toBeUndefined();
  });

  test('a kind taken off leaves both days; clearing clears all', () => {
    const both = done(['duha', 'witr'], 5, [part(D, ['duha'], 2), part(NEXT, ['witr'], 3)]);
    expect(bare(total(both, state(['witr'], 3)).byDay)).toEqual([part(NEXT, ['witr'], 3)]);
    expect(partsAfterTotal(both, { completed: false, types: [], rakat: 2 }, D, AT)).toEqual([]);
  });

  test('naming the kind of a bare mark does not count it twice', () => {
    const marked = total(undefined, state([], 2), D);
    expect(bare(marked.byDay)).toEqual([part(D, [], 2)]);
    expect(bare(total(marked, state(['duha'], 2), D).byDay)).toEqual([part(D, ['duha'], 2)]);
    expect(bare(total(marked, state(['witr'], 2), NEXT).byDay)).toEqual([part(NEXT, ['witr'], 2)]);
  });

  test('more rakat on a mark of unknown day does not create a Hijri day', () => {
    expect(total(done(['duha'], 2), state(['duha'], 4), NEXT).byDay).toBeUndefined();
  });
});

describe('any order of taps', () => {
  const KINDS = ['duha', 'ishraq', 'witr', 'tarawih', 'hajat'];
  // A small seeded generator: the same 400 runs every time
  const random = (seed) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const sum = (parts) => parts.reduce((s, p) => s + p.rakat, 0);
  const next = (r) => {
    const types = KINDS.filter(() => r() < 0.4);
    return {
      completed: r() > 0.15,
      types,
      rakat: Math.max(2, types.length * 2) + 2 * Math.floor(r() * 4),
    };
  };

  test('the day reads back as set, parts fit the total, the same tap twice changes nothing', () => {
    for (let run = 1; run <= 400; run++) {
      const r = random(run);
      const days = ['2027-02-09', D, NEXT];
      const rows = {};
      const check = () => {
        for (const [date, row] of Object.entries(rows)) {
          const parts = partsOf(row);
          expect(sum(parts)).toBeLessThanOrEqual(row.rakat);
          expect(new Set(parts.map((p) => p.day)).size).toBe(parts.length);
          for (const p of parts) {
            expect([0, 1]).toContain((Date.parse(p.day) - Date.parse(date)) / 86_400_000);
            for (const t of p.types) expect(row.types).toContain(t);
          }
        }
      };
      for (let i = 0; i < 12; i++) {
        const date = days[Math.floor(r() * 2)];
        const evening = r() < 0.5;
        const day = evening ? days[days.indexOf(date) + 1] : date;
        const want = next(r);
        if (r() < 0.5) {
          const other = days[days.indexOf(day) - (evening ? 0 : 1)];
          const save = () => {
            const s = setDay(rows[date], rows[other], day, want, AT);
            rows[date] = s.target;
            if (rows[other]) rows[other] = s.other;
          };
          save();
          const mine = Object.values(rows)
            .flatMap(partsOf)
            .filter((p) => p.day === day);
          expect([...new Set(mine.flatMap((p) => p.types))].sort()).toEqual(
            want.completed ? [...want.types].sort() : []
          );
          expect(sum(mine)).toBe(want.completed ? want.rakat : 0);
          const once = JSON.stringify(rows);
          save();
          expect(JSON.stringify(rows)).toBe(once);
        } else {
          const known = r() < 0.7 ? day : undefined;
          rows[date] = total(rows[date], want, known);
          const once = JSON.stringify(partsOf(rows[date]));
          rows[date] = total(rows[date], want, known);
          expect(JSON.stringify(partsOf(rows[date]))).toBe(once);
        }
        check();
      }
    }
  });
});
