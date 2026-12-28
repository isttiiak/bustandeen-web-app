import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { BTN_PRIMARY, BTN_QUIET, CARD, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { formatDayMonth } from '../../utils/localeDate.js';
import type { LastDayQuestion } from '../../utils/rayhanahState.js';
import { NOTE, daysBetween, shiftStr } from './rayhanahShared.js';
import type { RayhanahPage } from './useRayhanahPage.js';

// Past the longest days the schools and scholars differ on which days still excuse her. The app
// does not decide: it shows what each choice means, has none chosen, and counts nothing as missed
// until she has saved one (GitHub issue 431).

type Choice = 'usual' | 'longest' | 'other';

/** "Which was your last excused day?" */
export function LastDayForm({
  question: q,
  madhab,
  today,
  pending,
  onSave,
  onCancel,
}: {
  question: LastDayQuestion;
  madhab: 'hanafi' | 'majority';
  today: string;
  pending: boolean;
  onSave: (lastExcusedDay: string) => void;
  onCancel?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const saved = q.log.lastExcusedDay ?? null;
  const dayOf: Record<'usual' | 'longest', string | null> = {
    usual: q.usual === null ? null : shiftStr(q.log.startDate, q.usual - 1),
    longest: shiftStr(q.log.startDate, q.maxDays - 1),
  };
  const [choice, setChoice] = useState<Choice | null>(
    saved === null
      ? null
      : saved === dayOf.usual
        ? 'usual'
        : saved === dayOf.longest
          ? 'longest'
          : 'other'
  );
  const [other, setOther] = useState(saved ?? '');
  const chosen = choice === null ? '' : choice === 'other' ? other : (dayOf[choice] ?? '');
  const valid = chosen >= q.log.startDate && chosen <= q.latest;

  const effect = (last: string): string => {
    const lastDay = t('rayhanah.lastDay.last', 'Last day {{date}}.', {
      date: formatDayMonth(last),
    });
    const from = shiftStr(last, 1);
    if (from > today)
      return `${lastDay} ${t('rayhanah.lastDay.countTomorrow', 'Prayers count from tomorrow.')}`;
    if (from === today)
      return `${lastDay} ${t('rayhanah.lastDay.countToday', 'Prayers count from today.')}`;
    // Of a finished period only its own days change; the ones after it already count.
    const through = q.latest < today ? q.latest : shiftStr(today, -1);
    const past = daysBetween(last, through);
    return `${lastDay} ${
      past > 0
        ? t('rayhanah.lastDay.countPast', {
            date: formatDayMonth(from),
            count: past,
            defaultValue_one:
              'Prayers count from {{date}}: {{count, number}} past day to log or make up.',
            defaultValue_other:
              'Prayers count from {{date}}: {{count, number}} past days to log or make up.',
          })
        : t('rayhanah.lastDay.countFrom', 'Prayers count from {{date}}.', {
            date: formatDayMonth(from),
          })
    }`;
  };

  const option = (id: Choice, title: string, detail: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={choice === id}
      data-testid={`last-day-${id}`}
      onClick={() => setChoice(id)}
      className={`block w-full rounded-control border p-3 text-left transition-colors ${choice === id ? OPTION_ON : OPTION_OFF}`}
    >
      <span className="block text-sm font-bold">{title}</span>
      <span className="block text-xs text-white/70 mt-0.5 leading-relaxed">{detail}</span>
    </button>
  );

  return (
    <div className="space-y-3 text-left" data-testid="last-day-question">
      <h3 className="font-display text-lg font-bold text-white">
        {t('rayhanah.lastDay.ask', 'Which was your last excused day?')}
      </h3>
      <p className={NOTE}>
        {q.log.endDate === null
          ? t('rayhanah.lastDay.todayIs', 'Today is day {{day, number}}.', { day: q.dayCount })
          : t('rayhanah.lastDay.lasted', 'It lasted {{day, number}} days.', {
              day: q.dayCount,
            })}{' '}
        {q.log.type === 'nifas'
          ? discreet
            ? t(
                'rayhanah.lastDay.longestNifasWellness',
                'For post-natal bleeding this page counts {{max, number}} days as the longest.',
                { max: q.maxDays }
              )
            : t(
                'rayhanah.lastDay.longestNifas',
                'For post-natal bleeding Rayhanah counts {{max, number}} days as the longest.',
                { max: q.maxDays }
              )
          : madhab === 'hanafi'
            ? t(
                'rayhanah.lastDay.longestHanafi',
                'In the Ḥanafī school the longest is {{max, number}} days.',
                { max: q.maxDays }
              )
            : t(
                'rayhanah.lastDay.longestMajority',
                'For the majority (Shāfiʿī, Ḥanbalī, Mālikī) the longest is {{max, number}} days.',
                { max: q.maxDays }
              )}{' '}
        {t(
          'rayhanah.lastDay.differ',
          'Scholars differ on which days count from here, so the choice is yours. Please confirm with a scholar you trust.'
        )}
      </p>
      <div
        role="radiogroup"
        aria-label={t('rayhanah.lastDay.ask', 'Which was your last excused day?')}
        className="space-y-2"
      >
        {dayOf.usual !== null &&
          option(
            'usual',
            t('rayhanah.lastDay.usual', {
              count: q.usual ?? 0,
              defaultValue_one: 'My usual length, {{count, number}} day',
              defaultValue_other: 'My usual length, {{count, number}} days',
            }),
            effect(dayOf.usual)
          )}
        {option(
          'longest',
          t('rayhanah.lastDay.longest', 'The longest length, {{count, number}} days', {
            count: q.maxDays,
          }),
          effect(dayOf.longest!)
        )}
        {option(
          'other',
          t('rayhanah.lastDay.other', 'Another day'),
          choice === 'other' && valid
            ? effect(chosen)
            : t('rayhanah.lastDay.otherNote', 'You choose the date.')
        )}
      </div>
      {choice === 'other' && (
        <div>
          <label className="text-white/75 text-xs font-bold" htmlFor="last-excused-day">
            {t('rayhanah.lastDay.dateLabel', 'Last excused day')}
          </label>
          <input
            id="last-excused-day"
            type="date"
            value={other}
            min={q.log.startDate}
            max={q.latest}
            onChange={(e) => setOther(e.target.value)}
            className="input input-sm w-full mt-1 rounded-control bg-brand-surface/50 border-brand-border text-white"
          />
        </div>
      )}
      <button
        type="button"
        className={`${BTN_PRIMARY} w-full`}
        disabled={!valid || pending}
        onClick={() => onSave(chosen)}
      >
        {pending ? (
          <span className="loading loading-spinner loading-sm" />
        ) : (
          t('rayhanah.lastDay.save', 'Save my choice')
        )}
      </button>
      {saved === null ? (
        <p className="text-white/70 text-[11px] text-center">
          {t('rayhanah.lastDay.until', 'Until you choose, nothing is counted as missed.')}
        </p>
      ) : (
        onCancel && (
          <button type="button" className={`${BTN_QUIET} w-full`} onClick={onCancel}>
            {t('rayhanah.cancel', 'Cancel')}
          </button>
        )
      )}
    </div>
  );
}

/** The same question for a period that has already ended: a card under the arch. */
export function LastDayCard({ page }: { page: RayhanahPage }) {
  const { t } = useTranslation();
  const { lastDay, summary, today, editCycle, saveLastDay } = page;
  const [changing, setChanging] = useState(false);
  if (!lastDay || lastDay.log.endDate === null || !summary) return null;
  const saved = lastDay.log.lastExcusedDay;
  return (
    <section className={`${CARD} border-brand-pink/40 p-5`}>
      {saved && !changing ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-white/80 text-sm">
            {t('rayhanah.lastDay.yours', 'Your last excused day: {{date}}.', {
              date: formatDayMonth(saved),
            })}
          </p>
          <button type="button" className={BTN_QUIET} onClick={() => setChanging(true)}>
            {t('rayhanah.lastDay.change', 'Change my choice')}
          </button>
        </div>
      ) : (
        <LastDayForm
          question={lastDay}
          madhab={summary.madhab}
          today={today}
          pending={editCycle.isPending}
          onSave={(d) => saveLastDay(d, () => setChanging(false))}
          onCancel={() => setChanging(false)}
        />
      )}
    </section>
  );
}
