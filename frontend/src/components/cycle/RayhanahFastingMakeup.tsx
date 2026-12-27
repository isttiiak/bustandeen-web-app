import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CheckIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { type RamadanWindow } from '../../utils/ramadan.js';
import type { FastsToMakeUp } from '../../utils/fastsToMakeUp.js';
import { formatDayMonth, formatLocaleNumber } from '../../utils/localeDate.js';
import { CrescentIcon } from '../icons/IslamicIcons.js';
import { CARD, OPTION_OFF, OPTION_ON, SECTION_TITLE } from '../bustanStyles.js';
import { NOTE } from './rayhanahShared.js';
import { Ref } from './RayhanahBits.js';

/** "Fasts to make up": the dates her periods took in Ramadan, and the number she entered for
 * earlier years. Worked out from her periods, so nothing is asked and nothing can be missed. */
export default function RayhanahFastingMakeup({
  fasts,
  showRamadanQadaWarning,
  ramadanWindow,
}: {
  fasts: FastsToMakeUp;
  showRamadanQadaWarning: boolean;
  ramadanWindow: RamadanWindow;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // A Ramadan whose fasts are all made up leaves the card.
  const years = [...new Set(fasts.dates.map((d) => d.hijriYear))]
    .map((year) => ({ year, dates: fasts.dates.filter((d) => d.hijriYear === year) }))
    .filter((y) => y.dates.some((d) => !d.done));
  const enteredMadeUp = fasts.entered - fasts.enteredLeft;

  return (
    <section className={`${CARD} p-5 space-y-3`} data-testid="fasts-to-make-up">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={SECTION_TITLE}>
          <CrescentIcon className="w-5 h-5 text-brand-gold self-center" />
          {t('rayhanah.fasts.title', 'Fasts to make up')}
        </h2>
        <span className="text-brand-gold text-sm font-bold whitespace-nowrap">
          {t('rayhanah.fasts.left', '{{count, number}} left', { count: fasts.left })}
        </span>
      </div>
      <p className={NOTE}>
        {t('rayhanah.missedFastsMadeUp', 'Missed Ramadan fasts are made up after')} (
        <Ref href="https://sunnah.com/muslim:335" label="Muslim 335" />
        ).
      </p>
      {showRamadanQadaWarning && (
        <p className="text-brand-gold text-xs leading-relaxed flex items-start gap-1.5">
          <CrescentIcon className="w-4 h-4 shrink-0" />
          {t(
            'rayhanah.ramadanQadaWarning',
            'Ramadan starts in {{days}}, and {{count, number}} still to go before then.',
            {
              days: t('fasting.untilRamadan', {
                count: ramadanWindow.daysUntil,
                defaultValue_one: '{{count, number}} day',
                defaultValue_other: '{{count, number}} days',
              }),
              count: fasts.left,
            }
          )}
        </p>
      )}
      {years.map(({ year, dates }) => (
        <div key={year} className="space-y-2">
          <p className={NOTE}>
            {t('rayhanah.fasts.year', 'Ramadan {{year}}, worked out from your periods', {
              year: formatLocaleNumber(year, { useGrouping: false }),
            })}
          </p>
          <ul className="grid grid-cols-4 gap-2">
            {dates.map((d) => (
              <li
                key={d.date}
                className={`min-h-[44px] grid place-items-center text-center rounded-control border px-1 py-1.5 text-xs font-bold ${d.done ? OPTION_ON : OPTION_OFF}`}
              >
                <span>
                  {formatDayMonth(d.date)}
                  {d.done && (
                    <span className="flex items-center justify-center gap-0.5 text-[10px] font-normal text-white/70">
                      <CheckIcon className="w-3 h-3" aria-hidden="true" />
                      {t('rayhanah.madeUp', 'made up')}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {fasts.enteredLeft > 0 && (
        <div className="rounded-control border border-brand-border bg-brand-surface/50 p-3">
          <p className="text-sm font-bold text-white/85">
            {t('rayhanah.fasts.earlier', 'From earlier years')}
          </p>
          <p className={NOTE}>
            {t('rayhanah.fasts.entered', '{{count, number}}, the number you entered', {
              count: fasts.entered,
            })}
            {enteredMadeUp > 0 &&
              ` · ${t('rayhanah.fasts.enteredMadeUp', '{{count, number}} made up', { count: enteredMadeUp })}`}
          </p>
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-white/70 text-[11px] leading-relaxed">
          {years.length > 0 &&
            t('rayhanah.fasts.follows', 'If you correct a period, this list follows.')}
        </p>
        <button
          className="inline-flex items-center gap-0.5 text-brand-gold text-xs font-bold hover:underline whitespace-nowrap"
          onClick={() => navigate('/fasting')}
        >
          {t('rayhanah.openTrackerArrow', 'Open tracker')}
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
