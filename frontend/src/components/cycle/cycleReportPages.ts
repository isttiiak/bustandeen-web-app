import type { TFunction } from 'i18next';
import type { CycleReport, ReportItem } from '../../utils/cycleReport.js';
import { formatDayMonth } from '../../utils/localeDate.js';
import { aboutFacts, daysText, figureTiles, fullDate as date, num } from './cycleReportFacts.js';
import {
  A4,
  M,
  W,
  BOTTOM,
  INK,
  SOFT,
  LINE,
  PANEL,
  ROSE,
  BLUE,
  CLAY,
  FLOW,
  type Style,
  type Op,
  type ReportPage,
  type Measure,
} from './cycleReportParts.js';

/** Places the whole report on its pages. `measure` gives the width of words in a style. */
export function layoutCycleReport(
  r: CycleReport,
  shown: Record<ReportItem, boolean>,
  t: TFunction,
  measure: Measure
): ReportPage[] {
  const pages: ReportPage[] = [[]];
  let y = M;
  const days = (n: number) => daysText(n, t);

  const add = (op: Op) => pages[pages.length - 1]!.push(op);
  const text = (
    s: string,
    x: number,
    baseline: number,
    style: Style,
    align: 'left' | 'center' | 'right' = 'left'
  ) => add({ k: 'text', s, x, y: baseline, align, ...style });
  /** Starts a new page when `h` does not fit; true when it did. */
  const room = (h: number): boolean => {
    if (y + h <= BOTTOM) return false;
    pages.push([]);
    y = M;
    return true;
  };
  const wrap = (s: string, width: number, style: Style): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of s.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && measure(longer, style) > width) {
        lines.push(line);
        line = word;
      } else line = longer;
    }
    return [...lines, line];
  };
  const paragraph = (s: string, style: Style) => {
    for (const l of wrap(s, W, style)) {
      room(style.size + 4);
      text(l, M, y + style.size, style);
      y += style.size + 4;
    }
  };
  /** A heading that never stays alone at the foot of a page. */
  const heading = (s: string, needs: number) => {
    if (y > M) y += 18;
    room(26 + needs);
    text(s, M, y + 13, { size: 14, weight: 700, display: true, color: INK });
    y += 24;
  };

  // ── Title ────────────────────────────────────────────────────────────────
  add({ k: 'rect', x: M, y, w: 4, h: 36, r: 2, fill: ROSE });
  text(t('cycleReport.title', 'Menstrual cycle report'), M + 14, y + 18, {
    size: 21,
    weight: 700,
    display: true,
    color: INK,
  });
  text(
    [
      ...(r.from && r.to
        ? [
            t('cycleReport.period', {
              defaultValue: '{{from}} to {{to}}',
              from: date(r.from),
              to: date(r.to),
            }),
          ]
        : []),
      t('cycleReport.prepared', { defaultValue: 'Prepared {{date}}', date: date(r.today) }),
    ].join('  ·  '),
    M + 14,
    y + 34,
    { size: 9.5, color: SOFT }
  );
  y += 50;

  // ── About her ────────────────────────────────────────────────────────────
  const about = aboutFacts(r, shown, t);
  if (about.length) {
    const cols = 3;
    const colW = (W - 24) / cols;
    const valueStyle: Style = { size: 11, weight: 600 };
    const cells = about.map((a) => ({ ...a, lines: wrap(a.value, colW - 10, valueStyle) }));
    const rows: (typeof cells)[] = [];
    for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
    const heights = rows.map((row) => 20 + 14 * Math.max(...row.map((c) => c.lines.length)));
    const h = heights.reduce((a, b) => a + b, 0) + 14;
    add({ k: 'rect', x: M, y, w: W, h, r: 8, fill: PANEL, stroke: LINE });
    let top = y + 8;
    rows.forEach((row, ri) => {
      row.forEach((c, ci) => {
        const x = M + 12 + ci * colW;
        text(c.label, x, top + 9, { size: 8.5, color: SOFT });
        c.lines.forEach((l, li) =>
          text(l, x, top + 23 + li * 14, { ...valueStyle, color: c.color ?? INK })
        );
      });
      top += heights[ri]!;
    });
    y += h + 12;
  }

  // ── Figures ──────────────────────────────────────────────────────────────
  const tiles = figureTiles(r, shown, t);
  if (tiles.length) {
    const cols = 3;
    const gap = 10;
    const tw = (W - gap * (cols - 1)) / cols;
    tiles.forEach((tile, i) => {
      const x = M + (i % cols) * (tw + gap);
      const top = y + Math.floor(i / cols) * 58;
      add({ k: 'rect', x, y: top, w: tw, h: 50, r: 8, stroke: LINE });
      text(
        tile.value,
        x + tw / 2,
        top + 23,
        { size: 15, weight: 700, color: tile.color },
        'center'
      );
      text(tile.label, x + tw / 2, top + 39, { size: 8.5, color: SOFT }, 'center');
    });
    y += Math.ceil(tiles.length / cols) * 58;
    if (r.leftOut > 0 && (shown.avgCycle || shown.avgPeriod || shown.range || shown.regularity)) {
      y += 2;
      paragraph(
        t('cycleReport.leftOut', {
          defaultValue:
            'Left out of these figures: {{n}} (a cycle under 15 or over 60 days, or a period over 15 days).',
          n: num(r.leftOut),
        }),
        { size: 8.5, color: SOFT }
      );
    }
  }

  const legend = (
    items: Array<{ label: string; fill?: string; dots?: number; ink?: string; dashed?: boolean }>
  ) => {
    let x = M;
    for (const it of items) {
      if (it.dashed) {
        add({ k: 'line', x1: x, y1: y + 5, x2: x + 15, y2: y + 5, color: BLUE, dash: true });
      } else {
        const look = it.fill ? { fill: it.fill } : { stroke: ROSE };
        add({ k: 'rect', x, y, w: 14, h: 10, r: 3, ...look });
      }
      dots(x + 7, y + 5, it.dots ?? 0, it.ink ?? INK);
      text(it.label, x + 19, y + 8.5, { size: 8.5, color: SOFT });
      x += 19 + measure(it.label, { size: 8.5 }) + 16;
    }
    y += 18;
  };
  const dots = (cx: number, cy: number, n: number, fill: string) => {
    for (let i = 0; i < n; i++)
      add({ k: 'dot', x: cx + (i - (n - 1) / 2) * 3.6, y: cy, r: 1.1, fill });
  };

  // ── Cycle and period length ──────────────────────────────────────────────
  const hayd = r.episodes.filter((e) => e.type === 'hayd');
  if (shown.chart && hayd.length) {
    const H = 110;
    heading(t('cycleReport.chartTitle', 'Cycle and period length (days)'), H + 50);
    const avg = shown.avgCycle ? r.avgCycle : null;
    legend([
      { label: t('cycleReport.legendPeriod', 'Period'), fill: '#dc7d9f' },
      { label: t('cycleReport.legendRest', 'Rest of the cycle'), fill: '#cfe0e7' },
      ...(avg === null
        ? []
        : [{ label: t('cycleReport.avgCycle', 'Average cycle'), dashed: true }]),
    ]);
    y += 10;
    const max = Math.max(30, ...hayd.map((e) => Math.max(e.cycleDays ?? 0, e.periodDays)));
    const slot = W / Math.max(hayd.length, 6);
    const bw = Math.min(34, slot * 0.62);
    const base = y + H;
    const h = (n: number) => (n / max) * H;
    const bars = hayd.map((e, i) => ({
      e,
      x: M + i * slot + (slot - bw) / 2,
      period: Math.min(e.periodDays, e.cycleDays ?? e.periodDays),
    }));
    for (const { e, x, period } of bars) {
      if (e.cycleDays) {
        const top = h(e.cycleDays);
        add({ k: 'rect', x, y: base - top, w: bw, h: top, r: 3, fill: '#cfe0e7' });
      }
      add({ k: 'rect', x, y: base - h(period), w: bw, h: h(period), r: 3, fill: '#dc7d9f' });
    }
    add({ k: 'line', x1: M, y1: base, x2: M + W, y2: base, color: LINE });
    if (avg !== null) {
      const at = base - h(avg);
      add({ k: 'line', x1: M, y1: at, x2: M + W, y2: at, color: BLUE, dash: true });
    }
    // Every bar has its numbers while they fit; the dates need more room.
    const label = (n: number, mid: number, at: number, color: string, plate: boolean) => {
      const style: Style = { size: 8, weight: 600, color };
      const w = measure(num(n), style) + 4;
      if (plate) add({ k: 'rect', x: mid - w / 2, y: at - 8, w, h: 10, r: 2, fill: '#ffffff' });
      text(num(n), mid, at, style, 'center');
    };
    const dateEvery = Math.ceil(34 / slot);
    bars.forEach(({ e, x, period }, i) => {
      const mid = x + bw / 2;
      if (slot >= 15) {
        if (e.cycleDays) label(e.cycleDays, mid, base - h(e.cycleDays) - 4, BLUE, true);
        label(e.periodDays, mid, base - h(period) - 4, ROSE, !e.cycleDays);
      }
      if (i % dateEvery === 0) {
        text(formatDayMonth(e.start), mid, base + 11, { size: 7.5, color: SOFT }, 'center');
      }
    });
    y = base + 16;
  }

  // ── Every day of each period, by flow ────────────────────────────────────
  if (shown.days && r.episodes.length) {
    const cell = 21;
    const perRow = 18;
    const labelW = 116;
    const rowsOf = (n: number) => Math.ceil(n / perRow);
    heading(t('cycleReport.daysTitle', 'Days of each period, by flow'), 60);
    legend([
      { label: t('rayhanah.flow.light', 'Light'), ...FLOW.light },
      { label: t('rayhanah.flow.medium', 'Medium'), ...FLOW.medium },
      { label: t('rayhanah.flow.heavy', 'Heavy'), ...FLOW.heavy },
      { label: t('cycleReport.flowNone', 'Flow not noted') },
    ]);
    for (const e of [...r.episodes].reverse()) {
      const h = rowsOf(e.flow.length) * (cell + 3) + 4;
      room(h);
      text(date(e.start), M, y + 13, { size: 9.5, weight: 600, color: INK });
      if (e.type === 'nifas') {
        text(t('cycleReport.nifas', 'Post-natal'), M, y + 23, { size: 7.5, color: CLAY });
      }
      e.flow.forEach((d, i) => {
        const x = M + labelW + (i % perRow) * (cell + 1);
        const top = y + Math.floor(i / perRow) * (cell + 3);
        const look = d.flow ? FLOW[d.flow] : null;
        add({
          k: 'rect',
          x,
          y: top,
          w: cell - 1,
          h: cell - 1,
          r: 4,
          ...(look ? { fill: look.fill } : { stroke: '#e3b3c3' }),
        });
        text(
          num(Number(d.date.slice(8))),
          x + (cell - 1) / 2,
          top + (look ? 11 : 13),
          { size: 8, weight: 600, color: look?.ink ?? SOFT },
          'center'
        );
        if (look) dots(x + (cell - 1) / 2, top + 15.5, look.dots, look.ink);
      });
      y += h;
    }
  }

  // ── Tables ───────────────────────────────────────────────────────────────
  const table = (title: string, cols: Array<{ label: string; w: number }>, rows: string[][]) => {
    const style: Style = { size: 9, color: INK };
    const head = () => {
      add({ k: 'rect', x: M, y, w: W, h: 18, r: 4, fill: '#f3dce4' });
      let x = M + 8;
      for (const c of cols) {
        text(c.label, x, y + 12, { size: 8.5, weight: 700, color: INK });
        x += c.w * W;
      }
      y += 20;
    };
    heading(title, 46);
    head();
    rows.forEach((row) => {
      const cells = row.map((v, i) => wrap(v, cols[i]!.w * W - 12, style));
      const h = 6 + 12 * Math.max(...cells.map((c) => c.length));
      if (room(h)) head();
      let x = M + 8;
      cells.forEach((lines, i) => {
        lines.forEach((l, li) => text(l, x, y + 11 + li * 12, style));
        x += cols[i]!.w * W;
      });
      y += h;
      add({ k: 'line', x1: M, y1: y - 0.5, x2: M + W, y2: y - 0.5, color: LINE });
    });
  };

  if (shown.table && r.episodes.length) {
    table(
      t('cycleReport.tableTitle', 'Cycle history'),
      [
        { label: t('cycleReport.colStart', 'Started'), w: 0.21 },
        { label: t('cycleReport.colEnd', 'Ended'), w: 0.21 },
        { label: t('cycleReport.colPeriod', 'Period'), w: 0.17 },
        { label: t('cycleReport.colCycle', 'Cycle length'), w: 0.19 },
        { label: t('cycleReport.colType', 'Type'), w: 0.22 },
      ],
      [...r.episodes]
        .reverse()
        .map((e) => [
          date(e.start),
          e.end ? date(e.end) : t('cycleAnalytics.ongoing', 'ongoing'),
          days(e.periodDays),
          e.cycleDays === null ? '-' : days(e.cycleDays),
          e.type === 'nifas'
            ? t('cycleReport.nifas', 'Post-natal')
            : t('cycleReport.hayd', 'Period'),
        ])
    );
  }

  const tally = (title: string, rows: Array<{ label: string; days: number }>, color: string) => {
    heading(title, 18 * Math.min(rows.length, 3));
    const max = Math.max(...rows.map((x) => x.days));
    for (const row of rows) {
      room(17);
      text(row.label, M, y + 10, { size: 9.5, color: INK });
      const w = Math.max(4, (row.days / max) * (W - 190));
      add({ k: 'rect', x: M + 120, y: y + 2, w, h: 10, r: 3, fill: color });
      text(days(row.days), M + 126 + w, y + 10, { size: 8.5, weight: 600, color: SOFT });
      y += 17;
    }
  };
  const symptom = (id: string) => t(`rayhanah.symptom.${id}`, id);
  const mood = (id: string) => t(`rayhanah.mood.${id}`, id);
  if (shown.symptoms && r.symptoms.length)
    tally(
      t('cycleReport.symptomsTitle', 'Symptoms, by days noted'),
      r.symptoms.map((x) => ({ label: symptom(x.id), days: x.days })),
      '#e3a53f'
    );
  if (shown.moods && r.moods.length)
    tally(
      t('cycleReport.moodsTitle', 'Mood, by days noted'),
      r.moods.map((x) => ({ label: mood(x.id), days: x.days })),
      '#7fa9bb'
    );

  if (shown.notes && r.notes.length) {
    table(
      t('cycleReport.notesTitle', 'Daily notes'),
      [
        { label: t('cycleReport.colDate', 'Date'), w: 0.19 },
        { label: t('rayhanah.flowLabel', 'Flow'), w: 0.14 },
        { label: t('cycleReport.colSymptoms', 'Symptoms'), w: 0.39 },
        { label: t('cycleReport.colMood', 'Mood'), w: 0.28 },
      ],
      [...r.notes]
        .reverse()
        .map((d) => [
          date(d.date),
          d.flow ? t(`rayhanah.flow.${d.flow}`, d.flow) : '-',
          d.symptoms.map(symptom).join(', ') || '-',
          d.moods.map(mood).join(', ') || '-',
        ])
    );
  }

  // ── Foot of every page ───────────────────────────────────────────────────
  const foot: Style = { size: 8, color: SOFT };
  pages.forEach((p, i) => {
    p.push(
      { k: 'line', x1: M, y1: A4.h - 44, x2: M + W, y2: A4.h - 44, color: LINE },
      {
        k: 'text',
        s: t(
          'cycleReport.foot',
          'From entries logged in the Bustandeen app. Averages and dates are estimates, not a diagnosis.'
        ),
        x: M,
        y: A4.h - 30,
        align: 'left',
        ...foot,
      },
      {
        k: 'text',
        s: t('cycleReport.pageOf', {
          defaultValue: '{{n}} of {{total}}',
          n: num(i + 1),
          total: num(pages.length),
        }),
        x: M + W,
        y: A4.h - 30,
        align: 'right',
        ...foot,
      }
    );
  });
  return pages;
}
