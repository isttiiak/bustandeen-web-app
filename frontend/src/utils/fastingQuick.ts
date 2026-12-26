// Home's Fasting section (T3.4 E). It never makes its own ruling: it reads
// getDayRuling (utils/fastingRules.ts, the Fasting page's engine) and logs
// what the Fasting page itself would preselect for today, a voluntary fast of
// the day's best sunnah kind, else general (Istiak, 2026-10-09).

import { addDaysYmd, deviceYmd } from '@bustandeen/core';
import { getDayRuling, type DayRuling, type VoluntaryKind } from './fastingRules.js';
import { readHijriInputs } from './islamicCalendar.js';
import { mayBeEid, type OpenDay } from './openDay.js';

export type QuickFastPlan =
  /** Fasting is prohibited today: show the ruling, no Yes. */
  | { kind: 'haram'; title: string }
  /** The 30th fast or Eid, or the day after: say so, no Yes. */
  | { kind: 'open'; open: OpenDay }
  /** Ramadan: the Ramadan tracker owns logging. */
  | { kind: 'ramadan' }
  /** A disliked-alone day (lone Friday/Saturday, day of doubt): Yes opens the
   *  Fasting page, which weighs adjacent fasts and shows the warning. */
  | { kind: 'caution' }
  /** One-tap Yes logs this. */
  | { kind: 'log'; voluntaryKind: VoluntaryKind };

/** Days with their own virtue: fasting them is not singling out a Friday. */
const OWN_VIRTUE = ['arafah', 'ashura', 'ayyam_bid'];

export function quickFastPlan(ruling: DayRuling): QuickFastPlan {
  if (ruling.open && ruling.level === 'open') return { kind: 'open', open: ruling.open };
  if (ruling.level === 'haram') return { kind: 'haram', title: ruling.haram?.title ?? '' };
  if (ruling.level === 'ramadan') return { kind: 'ramadan' };
  if (ruling.cautions.length > 0) return { kind: 'caution' };
  return { kind: 'log', voluntaryKind: ruling.recommended[0]?.id ?? 'general' };
}

/** The next day (from tomorrow, up to `days` ahead) with a sunnah fast that
 *  may be fasted, and its kind; null when none in range. */
export function nextSunnahFast(
  from: Date,
  days = 7
): { date: Date; kind: VoluntaryKind; label: string; ruling: DayRuling } | null {
  const inputs = readHijriInputs();
  for (let i = 1; i <= days; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12);
    const r = getDayRuling(d);
    const best = r.recommended[0];
    // Nor a Friday or Saturday whose note says to join the day before it, when that day may be Eid.
    const needsDayBefore =
      r.cautions.some((c) => c.id !== 'day_of_doubt') &&
      !r.recommended.some((v) => OWN_VIRTUE.includes(v.id));
    if (r.hijriLabel && needsDayBefore && mayBeEid(inputs, addDaysYmd(deviceYmd(d), -1))) continue;
    if (r.level === 'normal' && best)
      return { date: d, kind: best.id, label: best.label, ruling: r };
  }
  return null;
}

/** Whether a suggested day would be a Friday fasted by itself, by the Fasting page's own rule: not when today's fast
 *  is the day before it, nor when the day has its own virtue. */
export function isFridayAlone(
  ruling: Pick<DayRuling, 'cautions' | 'recommended'>,
  dayBefore: string | undefined
): boolean {
  if (dayBefore === 'intended' || dayBefore === 'completed') return false;
  if (ruling.recommended.some((r) => OWN_VIRTUE.includes(r.id))) return false;
  return ruling.cautions.some((c) => c.id === 'friday_alone');
}
