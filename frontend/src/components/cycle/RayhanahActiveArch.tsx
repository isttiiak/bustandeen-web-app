import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { m as motion } from 'framer-motion';
import CycleGuidance from '../CycleGuidance.js';
import { FlowerIcon } from '../icons/IslamicIcons.js';
import { BTN_PRIMARY, BTN_QUIET } from '../bustanStyles.js';
import { formatDayMonth } from '../../utils/localeDate.js';
import { activeExcuses, lastDayUnanswered, usualLength } from '../../utils/rayhanahState.js';
import type { CycleActive } from '../../hooks/useCycle.js';
import { BTN_PINK, NOTE, PHRASES, formatDay, phraseOfDayIdx, shiftStr } from './rayhanahShared.js';
import { Medallion } from './RayhanahBits.js';
import { LastDayForm } from './RayhanahLastDay.js';
import type { RayhanahPage } from './useRayhanahPage.js';

/** The arch while a period is running: her excused days, a question about them, or, once she has
 * chosen her last excused day, open prayers while the bleeding goes on. */
export default function RayhanahActiveArch({
  page,
  active,
  arch,
}: {
  page: RayhanahPage;
  active: CycleActive;
  arch: string;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const { today, summary, lastDay, saveLastDay, stillGoing, sayStillGoing, openEnd } = page;
  const { endCycle, editCycle } = page;
  const [changing, setChanging] = useState(false);

  const excusing = activeExcuses(active, today);
  const asking = !!lastDay && (lastDayUnanswered(lastDay) || changing);
  const usual = summary ? usualLength(summary) : null;

  const change = (
    <button type="button" className={`${BTN_QUIET} w-full`} onClick={() => setChanging(true)}>
      {t('rayhanah.lastDay.change', 'Change my choice')}
    </button>
  );

  if (!excusing && !asking)
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${arch} border-brand-emerald/40 space-y-4`}
        data-testid="rayhanah-prayers-open"
      >
        <Medallion tone="emerald">
          <FlowerIcon className="w-8 h-8" />
        </Medallion>
        <div>
          <h2 className="font-display text-3xl font-bold text-white leading-tight">
            {t('rayhanah.lastDay.open', 'Prayers are open')}
          </h2>
          <p className="text-white/70 text-sm mt-1">
            {t('rayhanah.sinceDate', 'since {{date}}', {
              date: formatDay(shiftStr(active.lastExcusedDay!, 1)),
            })}
          </p>
        </div>
        <p className="text-white/75 text-sm leading-relaxed max-w-md mx-auto">
          {t(
            'rayhanah.lastDay.goOn',
            'You can go on noting the bleeding, day {{day, number}}. Your last excused day: {{date}}.',
            { day: active.dayCount, date: formatDayMonth(active.lastExcusedDay!) }
          )}
        </p>
        <div>
          <button
            className={`${BTN_PRIMARY} w-full h-12 text-base`}
            onClick={openEnd}
            disabled={endCycle.isPending}
          >
            {t('rayhanah.lastDay.stopped', 'The bleeding has stopped')}
          </button>
          <div className="mt-2">{change}</div>
        </div>
      </motion.section>
    );

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${arch} border-brand-pink/40 space-y-4`}
    >
      <Medallion tone="pink">
        <FlowerIcon className="w-8 h-8" />
      </Medallion>
      <div>
        <p className="text-brand-pink text-xs font-bold uppercase tracking-widest">
          {active.type === 'nifas'
            ? t('rayhanah.nifasHeader', 'Nifās: post-natal rest')
            : discreet
              ? t('rayhanah.haydHeaderWellness', 'Excused days')
              : t('rayhanah.haydHeader', 'Rayhanah days')}
        </p>
        <h2 className="font-display text-4xl font-bold text-white mt-2 leading-tight">
          {t('rayhanah.dayCount', 'Day {{count, number}}', { count: active.dayCount })}
        </h2>
        <p className="text-white/70 text-sm mt-1">
          {t('rayhanah.sinceDate', 'since {{date}}', { date: formatDay(active.startDate) })}
        </p>
      </div>

      {asking && summary ? (
        <>
          <LastDayForm
            question={lastDay}
            madhab={summary.madhab}
            today={today}
            pending={editCycle.isPending}
            onSave={(d) => saveLastDay(d, () => setChanging(false))}
            onCancel={() => setChanging(false)}
          />
          {!changing && (
            <button type="button" className={`${BTN_QUIET} w-full`} onClick={openEnd}>
              {t('rayhanah.lastDay.stopped', 'The bleeding has stopped')}
            </button>
          )}
        </>
      ) : (
        <>
          <p className="text-brand-pink text-sm leading-relaxed max-w-md mx-auto">
            {t(`rayhanah.phrase${phraseOfDayIdx()}`, PHRASES[phraseOfDayIdx()]!)}
          </p>
          {active.lastExcusedDay && (
            <div>
              <p className="text-white/80 text-sm">
                {t('rayhanah.lastDay.yours', 'Your last excused day: {{date}}.', {
                  date: formatDayMonth(active.lastExcusedDay),
                })}
              </p>
              {change}
            </div>
          )}
          {stillGoing && (
            <div
              className="rounded-control bg-brand-pink/10 border border-brand-pink/40 p-4 space-y-3"
              data-testid="still-going"
            >
              <h3 className="font-display text-lg font-bold text-white">
                {t('rayhanah.stillGoing.ask', 'Is it still going?')}
              </h3>
              <p className={NOTE}>
                {usual !== null &&
                  `${t('rayhanah.stillGoing.usual', {
                    count: usual,
                    defaultValue_one: 'Your period usually lasts {{count, number}} day.',
                    defaultValue_other: 'Your period usually lasts {{count, number}} days.',
                  })} `}
                {t('rayhanah.stillGoing.today', 'Today is day {{day, number}}.', {
                  day: active.dayCount,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className={`${BTN_PINK} flex-1`}
                  disabled={editCycle.isPending}
                  onClick={sayStillGoing}
                >
                  {t('rayhanah.stillGoing.yes', 'Yes, still going')}
                </button>
                <button type="button" className={`${BTN_PRIMARY} flex-1`} onClick={openEnd}>
                  {t('rayhanah.stillGoing.no', 'It has ended')}
                </button>
              </div>
              <p className="text-white/70 text-[11px]">
                {t('rayhanah.stillGoing.again', 'If it is, we ask again in 2 days.')}
              </p>
            </div>
          )}
          <div className="text-left">
            <CycleGuidance dayCount={active.dayCount} />
          </div>
          {!stillGoing && (
            <div>
              <button
                className={`${BTN_PRIMARY} w-full h-12 text-base`}
                onClick={openEnd}
                disabled={endCycle.isPending}
              >
                {endCycle.isPending ? (
                  <span className="loading loading-spinner" />
                ) : (
                  t('rayhanah.endPeriod', 'My period has ended')
                )}
              </button>
              <p className="text-white/70 text-[11px] mt-2">
                {t(
                  'rayhanah.endPeriodHelp',
                  'Tap when the bleeding has fully stopped. The ghusl guide opens next.'
                )}
              </p>
            </div>
          )}
        </>
      )}
    </motion.section>
  );
}
