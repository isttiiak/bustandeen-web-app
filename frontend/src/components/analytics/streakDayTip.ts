import type { TFunction } from 'i18next';
import { formatLocaleDate, formatLocaleNumber } from '../../utils/localeDate.js';

/** The tooltip of one day in the streak card's last seven days. */
export function streakDayTip(
  t: TFunction,
  day: { date: string; total: number; status?: string },
  dailyGoal: number | null | undefined
): string {
  const dayLabel = formatLocaleDate(new Date(`${day.date}T12:00:00`), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const count = formatLocaleNumber(day.total);
  const text = dailyGoal
    ? t('zikrAnalytics.streakCard.dayTipGoal', {
        day: dayLabel,
        count,
        pct: formatLocaleNumber(Math.round((day.total / dailyGoal) * 100)),
      })
    : t('zikrAnalytics.streakCard.dayTip', { day: dayLabel, count });
  if (day.status === 'grace') return `${text} - ${t('zikrAnalytics.streakCard.tipGrace')}`;
  if (day.status === 'missed') return `${text} - ${t('zikrAnalytics.streakCard.legendMissed')}`;
  if (day.status === 'pending') return `${text} - ${t('zikrAnalytics.streakCard.tipPending')}`;
  return text;
}
