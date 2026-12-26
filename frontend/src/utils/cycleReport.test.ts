import { describe, expect, it } from 'vitest';
import { layoutCycleReport } from '../components/cycle/cycleReportPages.js';
import i18n from '../i18n.js';
import {
  buildCycleCsv,
  buildCycleReport,
  pickCycles,
  REPORT_ITEMS,
  reportItemsWithData,
  type ReportItem,
} from './cycleReport.js';
import { ageInYears } from './birthday.js';
import type { CycleHistory } from './cycleStats.js';
import { buildPdf } from './pdfFile.js';

const TODAY = '2026-12-14';
const history: CycleHistory = {
  logs: [
    { type: 'hayd', startDate: '2026-08-01', endDate: '2026-08-06' },
    { type: 'hayd', startDate: '2026-08-29', endDate: '2026-09-02' },
    { type: 'hayd', startDate: '2026-11-07', endDate: '2026-11-12' }, // 70 days after the last
    { type: 'nifas', startDate: '2026-09-20', endDate: '2026-10-05' },
    { type: 'hayd', startDate: '2026-12-05', endDate: null },
  ],
  days: [
    { date: '2026-08-02', flow: 'light', symptoms: ['cramps'], moods: ['calm'] },
    { date: '2026-12-05', flow: 'heavy', symptoms: ['cramps', 'nausea'], moods: [] },
  ],
};
const person = {
  name: 'Amina',
  birthDate: '1998-12-15T00:00:00.000Z',
  heightCm: 160,
  weightKg: 55,
};
const report = (count: number | null = null, p: object = person) =>
  buildCycleReport(history, count, p, TODAY);
const only = (...on: ReportItem[]) =>
  Object.fromEntries(REPORT_ITEMS.map((i) => [i, on.includes(i)])) as Record<ReportItem, boolean>;
const words = (count: number | null, shown: Record<ReportItem, boolean>) =>
  layoutCycleReport(report(count), shown, i18n.t, (s, f) => s.length * f.size * 0.5)
    .flat()
    .flatMap((op) => (op.k === 'text' ? [op.s] : []))
    .join('\n');

describe('the cycles she chose', () => {
  it('takes the latest ones by period, with the notes and post-natal days in that span', () => {
    const last2 = pickCycles(history, 2);
    expect(last2.logs.map((l) => l.startDate)).toEqual(['2026-11-07', '2026-12-05']);
    expect(last2.days.map((d) => d.date)).toEqual(['2026-12-05']);
    expect(pickCycles(history, 3).logs.map((l) => l.type)).toEqual([
      'hayd',
      'nifas',
      'hayd',
      'hayd',
    ]);
    expect(pickCycles(history, 15).logs).toHaveLength(5);
    expect(pickCycles(history, null).days).toHaveLength(2);
  });

  it('counts figures over that range only', () => {
    expect(report().tracked).toBe(4);
    expect(report(2)).toMatchObject({ tracked: 2, avgCycle: 28, avgPeriod: 6 });
    expect(report(2).symptoms).toEqual([
      { id: 'cramps', days: 1 },
      { id: 'nausea', days: 1 },
    ]);
  });
});

describe('what a doctor reads', () => {
  it('says when an unusual length is not in the averages, and still lists it', () => {
    const r = report();
    expect(r.avgCycle).toBe(28);
    expect(r.leftOut).toBe(1);
    expect(r.episodes.map((e) => e.cycleDays)).toEqual([28, 70, null, 28, null]);
    expect(words(null, only('table'))).toContain('70 days');
  });

  it('counts an open period up to today and calls it ongoing', () => {
    expect(report().episodes.slice(-1)[0]).toMatchObject({ end: null, periodDays: 10 });
    expect(words(null, only('table'))).toContain('ongoing');
  });

  it('gives no expected date from one cycle, or while pregnant', () => {
    expect(report().next).not.toBeNull();
    expect(report(null, { ...person, pregnant: true }).next).toBeNull();
    const one = { logs: [history.logs[0]!], days: [] };
    expect(buildCycleReport(one, null, {}, TODAY).next).toBeNull();
    expect(buildCycleReport(one, null, {}, TODAY).avgCycle).toBeNull();
  });

  it('knows the age on the day', () => {
    expect(ageInYears(person.birthDate, TODAY)).toBe(27);
    expect(ageInYears(person.birthDate, '2026-12-15')).toBe(28);
    expect(ageInYears('', TODAY)).toBeNull();
  });
});

describe('what she left out stays out', () => {
  it('prints the name, age, body and notes only when switched on', () => {
    const bare = words(null, only('tracked'));
    for (const private_ of ['Amina', '27 years', '160 cm', '55 kg', 'Healthy', 'Cramps', 'Calm']) {
      expect(bare).not.toContain(private_);
    }
    expect(words(null, only('name'))).toContain('Amina');
    expect(words(null, only('notes'))).toContain('Cramps, Nausea');
  });

  it('offers only what has data', () => {
    const empty = buildCycleReport({ logs: [], days: [] }, null, {}, TODAY);
    expect(Object.values(reportItemsWithData(empty)).some(Boolean)).toBe(false);
    expect(reportItemsWithData(report()).bmi).toBe(true);
  });

  it('never goes below the foot of a page', () => {
    const long: CycleHistory = {
      logs: Array.from({ length: 60 }, (_, i) => {
        const d = new Date(Date.UTC(2022, 0, 1 + i * 28));
        const e = new Date(Date.UTC(2022, 0, 6 + i * 28));
        return {
          type: 'hayd' as const,
          startDate: d.toISOString().slice(0, 10),
          endDate: e.toISOString().slice(0, 10),
        };
      }),
      days: [],
    };
    const r = buildCycleReport(long, null, person, TODAY);
    const pages = layoutCycleReport(
      r,
      reportItemsWithData(r),
      i18n.t,
      (s, f) => s.length * f.size * 0.5
    );
    expect(pages.length).toBeGreaterThan(2);
    for (const op of pages.flat()) if (op.k === 'text') expect(op.y).toBeLessThanOrEqual(812);
  });
});

it('the CSV has the day of each note in its own column', () => {
  const rows = buildCycleCsv(history, TODAY).split('\n');
  expect(rows[0]).toBe('Type,Start Date,End Date,Duration (days),Day,Flow,Symptoms,Moods');
  expect(rows[1]).toBe('"hayd","2026-12-05","","ongoing","2026-12-05","heavy","cramps; nausea",""');
  expect(rows).toHaveLength(6);
});

it('writes a PDF whose index points at its objects', async () => {
  const pdf = buildPdf(
    [
      {
        jpeg: new Uint8Array([255, 216, 1, 2, 255, 217]),
        width: 10,
        height: 20,
        text: [
          { x: 1, y: 2, size: 9, text: 'Flow (heavy) · 5' },
          { x: 1, y: 2, size: 9, text: 'প্রবাহ' },
        ],
      },
    ],
    { w: 595, h: 842 }
  );
  const raw = new TextDecoder('latin1').decode(await pdf.arrayBuffer());
  const index = Number(/startxref\n(\d+)/.exec(raw)![1]);
  expect(raw.slice(index, index + 4)).toBe('xref');
  const offsets = [...raw.slice(index).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  offsets.forEach((at, i) => expect(raw.slice(at).startsWith(`${i + 1} 0 obj`)).toBe(true));
  expect(raw).toContain('(Flow \\(heavy\\) \\267 5) Tj');
  expect(raw.match(/ Tj/g)).toHaveLength(1); // Bangla is only in the picture
});
