import { useTranslation } from 'react-i18next';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { m as motion } from 'framer-motion';
import { HeartIcon } from '@heroicons/react/24/outline';
import { FlowerIcon, LeafIcon } from '../icons/IslamicIcons.js';
import { CARD } from '../bustanStyles.js';
import { BTN_PINK, formatDay, shiftStr } from './rayhanahShared.js';
import { Medallion } from './RayhanahBits.js';
import RayhanahActiveArch from './RayhanahActiveArch.js';
import { type RayhanahPage } from './useRayhanahPage.js';

export default function RayhanahArch({
  page,
  user,
}: {
  page: RayhanahPage;
  user: NonNullable<RayhanahPage['user']>;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const {
    today,
    summary,
    isLoading,
    isError,
    refetch,
    active,
    nextStartLabel,
    daysUntilNext,
    predictionPassed,
    pmsAlert,
    setStartDate,
    setStartType,
    setStartOpen,
  } = page;

  const ARCH =
    'rounded-arch border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-5 pt-10 pb-6 sm:px-8 text-center';

  return isLoading ? (
    <div className={`${CARD} p-10 grid place-items-center`}>
      <span className="loading loading-spinner loading-lg text-brand-pink" />
    </div>
  ) : isError ? (
    <div className={`${CARD} p-8 text-center space-y-3`}>
      <p className="text-white/70 text-sm">
        {t('rayhanah.loadError', "Couldn't load your cycle data.")}
      </p>
      <button className={BTN_PINK} onClick={() => void refetch()}>
        {t('rayhanah.tryAgain', 'Try again')}
      </button>
    </div>
  ) : active ? (
    <RayhanahActiveArch page={page} active={active} arch={ARCH} />
  ) : summary?.pregnancy?.active ? (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${ARCH} border-brand-emerald/40 space-y-3`}
    >
      <Medallion tone="emerald">
        <HeartIcon className="w-8 h-8" />
      </Medallion>
      <p className="text-brand-emerald text-xs font-bold uppercase tracking-widest">
        {t('rayhanah.pregnancyHeader', 'Expecting')}
      </p>
      <h2 className="font-display text-3xl font-bold text-white leading-tight">
        {summary.pregnancy.weeksAlong != null
          ? t('rayhanah.pregnancyWeek', 'Week {{week, number}}', {
              week: summary.pregnancy.weeksAlong,
            })
          : t('rayhanah.pregnancyHeader', 'Expecting')}
      </h2>
      <p className="text-white/75 text-sm leading-relaxed max-w-md mx-auto">
        {t(
          'rayhanah.pregnancyMessage',
          "May Allah grant you ease and a safe delivery. Cycle predictions are paused while you're expecting. Prayer and fasting are unaffected by pregnancy alone."
        )}
      </p>
      {summary.pregnancy.dueDate && (
        <p className="text-white/70 text-xs">
          {t('rayhanah.pregnancyDueDate', 'Expected due date: {{date}}', {
            date: formatDay(summary.pregnancy.dueDate),
          })}
        </p>
      )}
    </motion.section>
  ) : (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${ARCH} border-brand-border space-y-4`}
    >
      <Medallion tone="emerald">
        <LeafIcon className="w-8 h-8" />
      </Medallion>
      <div>
        <p className="text-brand-emerald text-xs font-bold uppercase tracking-widest">
          {t('rayhanah.daysOfPurity', 'Days of purity')}
        </p>
        <h2 className="font-display text-2xl font-bold text-white mt-2 leading-tight">
          {t('rayhanah.greeting', 'Assalamu alaikum, {{name}}', {
            name: user.displayName?.split(' ')[0] ?? t('rayhanah.sister', 'sister'),
          })}
        </h2>
      </div>
      <p className="text-white/75 text-sm leading-relaxed max-w-md mx-auto">
        {nextStartLabel && predictionPassed ? (
          t(
            'rayhanah.nextPeriodPassed',
            'Your period was expected around {{date}}. Cycles vary, so log it when it starts.',
            { date: nextStartLabel }
          )
        ) : nextStartLabel ? (
          <>
            {t(
              'rayhanah.nextPeriodPrediction',
              'Based on your history, your next period is expected around'
            )}{' '}
            <span className="text-brand-pink font-bold">{nextStartLabel}</span>{' '}
            {t('rayhanah.avgCycleNote', '(avg cycle {{days, number}} days).', {
              days: summary?.prediction.avgCycleDays ?? 0,
            })}
          </>
        ) : discreet ? (
          t(
            'rayhanah.firstCycleNoteWellness',
            'Log your first cycle, and the next one will be predicted from your rhythm.'
          )
        ) : (
          t(
            'rayhanah.firstCycleNote',
            'Log your first cycle and Rayhanah will learn your rhythm to predict the next one.'
          )
        )}
      </p>
      {pmsAlert && (
        <div className="rounded-control bg-brand-gold/10 border border-brand-gold/40 p-3 text-left text-xs leading-relaxed">
          <p className="font-bold text-brand-gold flex items-center gap-1.5">
            <FlowerIcon className="w-4 h-4 shrink-0" />
            {daysUntilNext === 0
              ? t('rayhanah.pmsToday', 'Your period may start today')
              : daysUntilNext === 1
                ? t('rayhanah.pmsTomorrow', 'Your period may start tomorrow')
                : t('rayhanah.pmsCountdown', '~{{days, number}} days until your expected period', {
                    days: daysUntilNext,
                  })}
          </p>
          <p className="text-white/75 mt-1">
            {t(
              'rayhanah.pmsSymptomNote',
              'You may notice PMS symptoms. Be gentle with yourself; extra dhikr and rest are your friends.'
            )}
          </p>
        </div>
      )}
      {summary?.prediction?.nextStart &&
        (summary?.prediction?.basedOnCycles ?? 0) > 0 &&
        !pmsAlert &&
        !predictionPassed && (
          <div className="rounded-control bg-brand-info/10 border border-brand-info/40 p-3 text-left text-xs leading-relaxed">
            <p className="font-bold text-brand-info flex items-center gap-1.5">
              <LeafIcon className="w-4 h-4 shrink-0" />
              {t('rayhanah.fertileWindowEstimate', 'Fertile window estimate')}
            </p>
            <p className="text-white/75 mt-1">
              ~{formatDay(shiftStr(summary.prediction.nextStart, -16))} –{' '}
              {formatDay(shiftStr(summary.prediction.nextStart, -12))}
              <span className="text-white/70">
                {' '}
                ·{' '}
                {t('rayhanah.ovulationApprox', 'ovulation ~{{date}}', {
                  date: formatDay(shiftStr(summary.prediction.nextStart, -14)),
                })}
              </span>
            </p>
          </div>
        )}
      <button
        className={`${BTN_PINK} w-full h-12 text-base`}
        onClick={() => {
          setStartDate(today);
          setStartType('hayd');
          setStartOpen(true);
        }}
      >
        <FlowerIcon className="w-5 h-5" />
        {t('rayhanah.myPeriodStarted', 'My period started')}
      </button>
    </motion.section>
  );
}
