import type { TFunction } from 'i18next';
import type { CycleReport, ReportItem } from '../../utils/cycleReport.js';
import { formatDayMonth, formatLocaleNumber } from '../../utils/localeDate.js';
import { BLUE, BMI, INK, REGULARITY, ROSE } from './cycleReportParts.js';

// The words at the top of the report: who it is about, and the figures.

export const num = (n: number) => formatLocaleNumber(n, { maximumFractionDigits: 1 });
export const fullDate = (d: string) => formatDayMonth(d, true);
export const daysText = (n: number, t: TFunction): string =>
  n === 1
    ? t('cycleReport.oneDay', '1 day')
    : t('cycleReport.nDays', { defaultValue: '{{n}} days', n: num(n) });

type Shown = Record<ReportItem, boolean>;

export function aboutFacts(r: CycleReport, shown: Shown, t: TFunction) {
  const about: Array<{ label: string; value: string; color?: string }> = [];
  if (shown.name && r.name) about.push({ label: t('cycleReport.name', 'Name'), value: r.name });
  if (shown.age && r.age !== null)
    about.push({
      label: t('cycleReport.age', 'Age'),
      value: t('cycleReport.years', { defaultValue: '{{n}} years', n: num(r.age) }),
    });
  if (shown.body && r.heightCm !== null)
    about.push({ label: t('rayhanah.heightLabel', 'Height'), value: `${num(r.heightCm)} cm` });
  if (shown.body && r.weightKg !== null)
    about.push({ label: t('rayhanah.weightLabel', 'Weight'), value: `${num(r.weightKg)} kg` });
  if (shown.bmi && r.bmi)
    about.push({
      label: t('rayhanah.bmi', 'BMI'),
      value: `${num(r.bmi.value)} · ${t(`rayhanah.${r.bmi.key}`, r.bmi.label)}`,
      color: BMI[r.bmi.key] ?? INK,
    });
  if (shown.pregnancy && r.pregnant)
    about.push({
      label: t('cycleReport.pregnancy', 'Pregnancy'),
      value: t('cycleReport.pregnantNow', 'Pregnant now'),
    });
  return about;
}

export function figureTiles(r: CycleReport, shown: Shown, t: TFunction) {
  const days = (n: number) => daysText(n, t);
  const tiles: Array<{ value: string; label: string; color: string }> = [];
  if (shown.tracked)
    tiles.push({
      value: num(r.tracked),
      label: t('cycleReport.tracked', 'Cycles in this report'),
      color: ROSE,
    });
  if (shown.avgCycle && r.avgCycle !== null)
    tiles.push({
      value: days(r.avgCycle),
      label: t('cycleReport.avgCycle', 'Average cycle'),
      color: BLUE,
    });
  if (shown.avgPeriod && r.avgPeriod !== null)
    tiles.push({
      value: days(r.avgPeriod),
      label: t('cycleReport.avgPeriod', 'Average period'),
      color: ROSE,
    });
  if (shown.range && r.shortest !== null && r.longest !== null)
    tiles.push({
      value:
        r.shortest === r.longest
          ? days(r.shortest)
          : t('cycleReport.rangeValue', {
              defaultValue: '{{from}} to {{to}} days',
              from: num(r.shortest),
              to: num(r.longest),
            }),
      label: t('cycleReport.range', 'Shortest and longest cycle'),
      color: BLUE,
    });
  if (shown.regularity && r.regularity)
    tiles.push({
      value: t(`cycleAnalytics.regularity.${r.regularity.key}`, r.regularity.label),
      label: t('cycleReport.regularity', {
        defaultValue: 'Regularity (varies by {{n}} days)',
        n: num(r.regularity.sd),
      }),
      color: REGULARITY[r.regularity.key] ?? INK,
    });
  if (shown.next && r.next)
    tiles.push({
      value: `${formatDayMonth(r.next.from)} - ${formatDayMonth(r.next.to)}`,
      label: t('cycleReport.next', 'Next period expected'),
      color: ROSE,
    });
  return tiles;
}
