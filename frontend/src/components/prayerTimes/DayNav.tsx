import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { addDaysYmd, formatTime, ymdNoon, type PrayerTimesResult } from '@bustandeen/core';
import { formatHijriDate, getHijriOfDay } from '../../utils/islamicCalendar.js';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { CARD } from '../bustanStyles.js';
import { FIRST_DAY, LAST_DAY, isShowableDay } from './dayRange.js';

const NAV_BTN =
  'shrink-0 w-11 h-11 grid place-items-center rounded-control border border-brand-border bg-brand-deep text-white/75 hover:text-white hover:border-brand-emerald/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors';

/**
 * The day whose times are listed: a day back, a day on, or any day from the calendar. It stands under the arch,
 * whose clock stays on now. Another day also says its suhoor and iftar, which the arch gives for the next fast only.
 */
export default function DayNav({
  day,
  today,
  other,
  onPick,
}: {
  /** The day shown, YYYY-MM-DD at the saved place. */
  day: string;
  today: string;
  /** The day's times when it is not today. */
  other: PrayerTimesResult | null;
  onPick: (day: string) => void;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  // Uncontrolled: a controlled date input would wipe a year while it is being typed.
  useEffect(() => {
    if (input.current && input.current.value !== day) input.current.value = day;
  }, [day]);

  const away = day !== today;
  const date = formatLocaleDate(ymdNoon(day), {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const hijri = away ? getHijriOfDay(day) : null;

  return (
    <div className={`${CARD} p-2`} data-testid="prayer-day-nav">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPick(addDaysYmd(day, -1))}
          disabled={day <= FIRST_DAY}
          aria-label={t('salatTracker.previousDay', 'Previous day')}
          className={NAV_BTN}
        >
          <ChevronLeftIcon className="w-5 h-5" aria-hidden />
        </button>
        <div className="relative flex-1 min-w-0 min-h-[44px] grid place-items-center rounded-control border border-transparent hover:border-brand-emerald/40 focus-within:border-brand-emerald transition-colors">
          <div className="text-center" aria-live="polite">
            <p className="text-white font-bold text-sm inline-flex items-center gap-1.5">
              <CalendarDaysIcon className="w-4 h-4 shrink-0 text-brand-emerald" aria-hidden />
              {away ? date : t('common.today', 'Today')}
            </p>
            <p className={`text-xs ${away ? 'text-brand-gold' : 'text-white/70'}`}>
              {away ? hijri && formatHijriDate(hijri) : date}
            </p>
          </div>
          {/* The browser's own date picker, laid over the date */}
          <input
            ref={input}
            type="date"
            defaultValue={day}
            min={FIRST_DAY}
            max={LAST_DAY}
            aria-label={t('fasting.pickDay', 'Pick any day from the calendar')}
            title={t('fasting.pickDay', 'Pick any day from the calendar')}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker();
              } catch {
                // An older browser: it opens its picker by itself, or the date is typed.
              }
            }}
            onChange={(e) => {
              if (isShowableDay(e.target.value)) onPick(e.target.value);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
        <button
          type="button"
          onClick={() => onPick(addDaysYmd(day, 1))}
          disabled={day >= LAST_DAY}
          aria-label={t('salatTracker.nextDay', 'Next day')}
          className={NAV_BTN}
        >
          <ChevronRightIcon className="w-5 h-5" aria-hidden />
        </button>
      </div>
      {away && (
        <div className="mt-2 pt-1 border-t border-brand-border flex flex-wrap items-center justify-center gap-x-4">
          {other && (
            <p className="text-white/75 text-xs tabular-nums" data-testid="prayer-day-fast">
              {t('prayerTimes.suhoorEnds', 'Suhoor ends')} {formatTime(other.sehri)} ·{' '}
              {t('prayerTimes.iftar', 'Iftar (Maghrib)')} {formatTime(other.maghrib)}
            </p>
          )}
          <button
            type="button"
            onClick={() => onPick(today)}
            className="min-h-[44px] px-2 text-xs font-bold text-brand-emerald hover:underline underline-offset-2"
          >
            {t('prayerTimes.backToToday', 'Back to today')}
          </button>
        </div>
      )}
    </div>
  );
}
