import { useTranslation } from 'react-i18next';
import { useDiscreet, useShownDone } from '../../hooks/useDiscreet.js';
import { m as motion } from 'framer-motion';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { formatLocaleDate, formatLocaleNumber } from '../../utils/localeDate.js';
import { todayStr, dayDotClass, friendlyDate } from './salatParts.js';

export interface SalatWeekStripProps {
  calendarOpen: boolean;
  selectedDate: string;
  setCalMonth: React.Dispatch<React.SetStateAction<string>>;
  setCalendarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setExpandedPrayer: React.Dispatch<
    React.SetStateAction<import('../../hooks/useSalatLog.js').PrayerId | null>
  >;
  setSelectedDate: React.Dispatch<React.SetStateAction<string>>;
  /** Rayhanah days: a flower-coloured dot, never a missed one (discreet mode: an ordinary full day) */
  excusedDates: ReadonlySet<string>;
  /** Her days are known. Before that a past day has no dot: it could be one of them. */
  known: boolean;
  weekDays: { date: string; completed: number; total: number }[];
}

export default function SalatWeekStrip({
  calendarOpen,
  selectedDate,
  setCalMonth,
  setCalendarOpen,
  setExpandedPrayer,
  setSelectedDate,
  excusedDates,
  known,
  weekDays,
}: SalatWeekStripProps) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const shownDone = useShownDone();
  return (
    <>
      {weekDays.length > 0 && (
        <div className="flex items-stretch gap-1">
          {weekDays.map((d) => {
            const isSel = d.date === selectedDate;
            const isTod = d.date === todayStr();
            const isFutureDay = d.date > todayStr();
            const silent = !known && !isTod;
            const hasData = !isFutureDay && !silent;
            const isExcused = !discreet && excusedDates.has(d.date);
            const completed = discreet ? shownDone(d.date, d.completed) : d.completed;
            const dot = isExcused
              ? 'bg-brand-pink'
              : hasData
                ? dayDotClass(completed)
                : silent && !isFutureDay
                  ? 'bg-transparent'
                  : 'bg-white/15';
            // The visible text of the button (weekday letter + date number); the
            // accessible name must contain it, so voice control can say it.
            const shortLabel = `${formatLocaleDate(new Date(d.date + 'T12:00:00'), { weekday: 'narrow' })} ${formatLocaleNumber(parseInt(d.date.slice(8), 10))}`;
            return (
              <motion.button
                key={d.date}
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  setSelectedDate(d.date);
                  setExpandedPrayer(null);
                  setCalendarOpen(false);
                }}
                aria-label={t('salatTracker.selectDay', 'Select {{short}} ({{day}})', {
                  short: shortLabel,
                  day: friendlyDate(d.date, t),
                })}
                aria-pressed={isSel}
                className={`hit-44 flex-1 min-w-0 flex flex-col items-center gap-1 py-2 rounded-control border transition-colors ${
                  isSel
                    ? 'bg-brand-deep border-brand-emerald/50 shadow-elev-1'
                    : 'bg-brand-deep/50 border-brand-border/60 hover:border-brand-emerald/30'
                }`}
              >
                <span
                  className={`text-[9px] uppercase font-bold ${isTod ? 'text-brand-emerald' : 'text-white/50'}`}
                >
                  {formatLocaleDate(new Date(d.date + 'T12:00:00'), { weekday: 'narrow' })}
                </span>
                {/* Whitespace between the two flex items is not drawn, but it keeps
                    the visible text "T 10" (not "T10") for the accessible name. */}{' '}
                <span className={`text-xs font-bold ${isSel ? 'text-white' : 'text-white/70'}`}>
                  {formatLocaleNumber(parseInt(d.date.slice(8), 10))}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${dot}`}
                  title={
                    isExcused
                      ? t('salatTracker.excusedPrayer', 'Excused')
                      : hasData
                        ? t('salatTracker.prayedOfFive', '{{done}} of {{total}} prayed', {
                            done: formatLocaleNumber(completed),
                            total: formatLocaleNumber(5),
                          })
                        : undefined
                  }
                  aria-hidden="true"
                />
                {isExcused && (
                  <span className="sr-only">{t('salatTracker.excusedPrayer', 'Excused')}</span>
                )}
              </motion.button>
            );
          })}
          {/* Calendar toggle button — opens the full-month view */}
          <button
            onClick={() => {
              setCalMonth(selectedDate.substring(0, 7));
              setCalendarOpen((o) => !o);
            }}
            aria-label={t('salatTracker.openCalendar', 'Open month calendar')}
            title={t('salatTracker.openCalendar', 'Open month calendar')}
            aria-expanded={calendarOpen}
            className={`shrink-0 flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-control border transition-colors ${
              calendarOpen
                ? 'bg-brand-emerald/15 border-brand-emerald/50 text-brand-emerald'
                : 'bg-brand-deep/50 border-brand-border/60 text-white/60 hover:border-brand-emerald/30 hover:text-white'
            }`}
          >
            <CalendarDaysIcon className="w-4 h-4" />
            <span className="text-[9px] font-bold uppercase">
              {formatLocaleDate(new Date(selectedDate.substring(0, 7) + '-15T12:00:00'), {
                month: 'narrow',
              })}
            </span>
          </button>
        </div>
      )}
    </>
  );
}
