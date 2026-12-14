import { computeCycleStats, daysBetween, type CycleHistory } from './cycleStats.js';
import { computeBmi, bmiCategory } from './bodyStats.js';

// What goes into the report a sister downloads for her doctor. Everything here runs on her
// device: the report is never sent to or kept by the server.

/** Each can be left out of the report. */
export const REPORT_ITEMS = [
  'name',
  'age',
  'body',
  'bmi',
  'pregnancy',
  'tracked',
  'avgCycle',
  'avgPeriod',
  'range',
  'regularity',
  'next',
  'chart',
  'days',
  'table',
  'symptoms',
  'moods',
  'notes',
] as const;
export type ReportItem = (typeof REPORT_ITEMS)[number];

/** How many of the latest cycles to take; null is all of them. */
export type ReportRange = number | null;

/** The latest `count` cycles with their notes. Post-natal bleeding has no place in the count,
 * and comes along when it falls inside the same span. */
export function pickCycles(history: CycleHistory, count: ReportRange): CycleHistory {
  const logs = [...history.logs].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const days = [...history.days].sort((a, b) => a.date.localeCompare(b.date));
  const hayd = logs.filter((l) => l.type === 'hayd');
  if (count === null || count >= hayd.length) return { logs, days };
  const from = hayd[hayd.length - Math.max(1, count)]!.startDate;
  return {
    logs: logs.filter((l) => l.startDate >= from),
    days: days.filter((d) => d.date >= from),
  };
}

export function ageInYears(birthDate: string | null | undefined, today: string): number | null {
  const birth = birthDate?.slice(0, 10);
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return null;
  const years =
    Number(today.slice(0, 4)) -
    Number(birth.slice(0, 4)) -
    (today.slice(5) < birth.slice(5) ? 1 : 0);
  return years >= 0 && years < 130 ? years : null;
}

export interface ReportPerson {
  name?: string | null | undefined;
  birthDate?: string | null | undefined;
  heightCm?: number | null | undefined;
  weightKg?: number | null | undefined;
  pregnant?: boolean | undefined;
}

export type CycleReport = ReturnType<typeof buildCycleReport>;

export function buildCycleReport(
  history: CycleHistory,
  count: ReportRange,
  person: ReportPerson,
  today: string
) {
  const picked = pickCycles(history, count);
  const stats = computeCycleStats(picked, today);
  const hayd = picked.logs.filter((l) => l.type === 'hayd');
  const noteOn = new Map(picked.days.map((d) => [d.date, d]));

  const episodes = picked.logs.map((l) => {
    const next = l.type === 'hayd' ? hayd[hayd.indexOf(l) + 1] : undefined;
    const end = l.endDate ?? (l.startDate > today ? l.startDate : today);
    const length = daysBetween(l.startDate, end) + 1;
    return {
      type: l.type,
      start: l.startDate,
      end: l.endDate,
      periodDays: length,
      cycleDays: next ? daysBetween(l.startDate, next.startDate) : null,
      flow: Array.from({ length: Math.min(length, 60) }, (_, i) => {
        const d = new Date(`${l.startDate}T12:00:00Z`);
        d.setUTCDate(d.getUTCDate() + i);
        const date = d.toISOString().slice(0, 10);
        return { date, flow: noteOn.get(date)?.flow ?? null };
      }),
    };
  });

  const tally = (key: 'symptoms' | 'moods') => {
    const n = new Map<string, number>();
    for (const d of picked.days) for (const id of d[key]) n.set(id, (n.get(id) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([id, days]) => ({ id, days }));
  };

  // The expected date uses the whole history, as on the analytics page, whatever the range.
  // None while pregnant (periods stop), and none from a single cycle: the page then assumes
  // 28 days, which a doctor must not read as hers.
  const whole = computeCycleStats(history, today);
  const next =
    person.pregnant || whole.gaps.length === 0
      ? undefined
      : whole.windows.find((w) => w.to >= today);

  const { heightCm, weightKg } = person;
  const bmi = heightCm && weightKg ? computeBmi(heightCm, weightKg) : null;

  return {
    today,
    from: picked.logs[0]?.startDate ?? null,
    to: picked.logs.reduce<string | null>((m, l) => {
      const end = l.endDate ?? today;
      return !m || end > m ? end : m;
    }, null),
    name: person.name?.trim() || null,
    age: ageInYears(person.birthDate, today),
    heightCm: heightCm ?? null,
    weightKg: weightKg ?? null,
    bmi: bmi ? { value: bmi, ...bmiCategory(bmi) } : null,
    pregnant: !!person.pregnant,
    tracked: hayd.length,
    avgCycle: stats.gaps.length ? Math.round(stats.mean) : null,
    avgPeriod: stats.lengths.length ? Math.round(stats.meanLen) : null,
    shortest: stats.shortest,
    longest: stats.longest,
    regularity: stats.gaps.length > 1 ? { ...stats.regularity, sd: Math.round(stats.sd) } : null,
    next: next ?? null,
    /** Lengths the averages leave out (computeCycleStats); the report says so under the tiles. */
    leftOut:
      episodes.filter((e) => e.cycleDays !== null && (e.cycleDays < 15 || e.cycleDays > 60))
        .length +
      episodes.filter((e) => e.type === 'hayd' && e.end !== null && e.periodDays > 15).length,
    episodes,
    symptoms: tally('symptoms'),
    moods: tally('moods'),
    notes: picked.days,
  };
}

/** Which items have anything to show. The others cannot be switched on. */
export function reportItemsWithData(r: CycleReport): Record<ReportItem, boolean> {
  return {
    name: !!r.name,
    age: r.age !== null,
    body: r.heightCm !== null || r.weightKg !== null,
    bmi: r.bmi !== null,
    pregnancy: r.pregnant,
    tracked: r.tracked > 0,
    avgCycle: r.avgCycle !== null,
    avgPeriod: r.avgPeriod !== null,
    range: r.shortest !== null,
    regularity: r.regularity !== null,
    next: r.next !== null,
    chart: r.episodes.some((e) => e.type === 'hayd'),
    days: r.episodes.length > 0,
    table: r.episodes.length > 0,
    symptoms: r.symptoms.length > 0,
    moods: r.moods.length > 0,
    notes: r.notes.length > 0,
  };
}

/** One row per noted day of an episode, or one row for an episode without notes. */
export function buildCycleCsv(history: CycleHistory, today: string): string {
  const rows = [
    ['Type', 'Start Date', 'End Date', 'Duration (days)', 'Day', 'Flow', 'Symptoms', 'Moods'],
  ];
  for (const l of [...history.logs].sort((a, b) => b.startDate.localeCompare(a.startDate))) {
    const head = [
      l.type,
      l.startDate,
      l.endDate ?? '',
      l.endDate ? String(daysBetween(l.startDate, l.endDate) + 1) : 'ongoing',
    ];
    const notes = history.days.filter(
      (d) => d.date >= l.startDate && d.date <= (l.endDate ?? today)
    );
    if (notes.length === 0) rows.push([...head, '', '', '', '']);
    for (const d of notes) {
      rows.push([...head, d.date, d.flow ?? '', d.symptoms.join('; '), d.moods.join('; ')]);
    }
  }
  return rows.map((r, i) => (i === 0 ? r.join(',') : r.map((v) => `"${v}"`).join(','))).join('\n');
}
