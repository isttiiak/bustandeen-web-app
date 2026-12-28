import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY } from '../bustanStyles.js';
import type { CycleSummary, EndMark, StartMark, useAddPastCycle } from '../../hooks/useCycle.js';
import { OfflineQueuedError } from '../../utils/syncOutbox.js';
import CycleMomentQuestions, { MomentWhy } from './CycleMomentQuestions.js';
import RayhanahSchoolQuestion, { type School } from './RayhanahSchoolQuestion.js';
import {
  FORGOTTEN,
  isPastPeriodAnswered,
  pastPeriodRequest,
  type PastAnswer,
} from './cyclePastAnswers.js';

interface Props {
  pastOpen: boolean;
  setPastOpen: (open: boolean) => void;
  pastStart: string;
  setPastStart: (date: string) => void;
  pastEnd: string;
  setPastEnd: (date: string) => void;
  pastType: 'hayd' | 'nifas';
  setPastType: (type: 'hayd' | 'nifas') => void;
  addPast: ReturnType<typeof useAddPastCycle>;
  today: string;
  summary: Pick<CycleSummary, 'madhab' | 'madhabChosen'> | undefined;
}

const DATE_INPUT =
  'input input-bordered w-full mt-1 rounded-control bg-brand-surface/50 border-brand-border text-white';

/** "Log a past period": a portaled dialog with the type, the two dates, and before or after
 * which prayer it started and stopped. */
export function CyclePastPeriodDialog(props: Props) {
  const { t } = useTranslation();
  const { pastOpen, setPastOpen } = props;
  if (!pastOpen) return null;
  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setPastOpen(false);
      }}
    >
      <div
        className="w-full max-w-sm rounded-card bg-brand-deep border border-brand-pink/40 shadow-elev-3 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-label={t('cycleAnalytics.logPastPeriodTitle', 'Log a past period')}
      >
        <h3 className="font-display text-white font-bold text-xl flex items-center gap-2">
          <CalendarDaysIcon className="w-6 h-6 text-brand-pink" />
          {t('cycleAnalytics.logPastPeriodTitle', 'Log a past period')}
        </h3>
        <CyclePastPeriodForm {...props} />
      </div>
    </div>,
    document.body
  );
}

/** Mounted only while the dialog is open, so each time starts with fresh questions. */
export function CyclePastPeriodForm({
  setPastOpen,
  pastStart,
  setPastStart,
  pastEnd,
  setPastEnd,
  pastType,
  setPastType,
  addPast,
  today,
  summary,
}: Props) {
  const { t } = useTranslation();
  // As before her first period (RayhanahStartDialog): the questions follow her school, so it is
  // asked when she never chose one, and never assumed.
  const askSchool = summary?.madhabChosen === false;
  const [chosenSchool, setChosenSchool] = useState<School | null>(null);
  const [schoolDone, setSchoolDone] = useState(!askSchool);
  const school: School = chosenSchool ?? summary?.madhab ?? 'majority';

  const [startAnswer, setStartAnswer] = useState<PastAnswer<StartMark>>(null);
  const [endAnswer, setEndAnswer] = useState<PastAnswer<EndMark>>(null);
  const period = {
    startDate: pastStart,
    endDate: pastEnd,
    type: pastType,
    start: startAnswer,
    end: endAnswer,
  };

  if (!schoolDone)
    return (
      <RayhanahSchoolQuestion
        school={chosenSchool}
        setSchool={setChosenSchool}
        onContinue={() => setSchoolDone(true)}
      />
    );

  return (
    <>
      <div className="flex gap-2">
        {(['hayd', 'nifas'] as const).map((item) => (
          <button
            key={item}
            aria-pressed={pastType === item}
            className={`flex-1 rounded-control border px-3 py-2 text-xs font-bold transition-colors ${pastType === item ? 'bg-brand-pink/15 border-brand-pink/60 text-brand-pink' : 'bg-brand-surface/50 border-brand-border text-white/75 hover:text-white'}`}
            onClick={() => setPastType(item)}
          >
            {item === 'hayd'
              ? t('cycleAnalytics.periodHayd', 'Period')
              : t('cycleAnalytics.postNatal', 'Nifās')}
          </button>
        ))}
      </div>
      {/* An answer belongs to its day: another date needs a new one. */}
      <div role="group" aria-label={t('cycleAnalytics.started', 'Started')} className="space-y-3">
        <div>
          <label className="text-white/75 text-xs font-bold" htmlFor="past-start">
            {t('cycleAnalytics.started', 'Started')}
          </label>
          <input
            id="past-start"
            type="date"
            value={pastStart}
            max={today}
            onChange={(e) => {
              setPastStart(e.target.value);
              setStartAnswer(null);
            }}
            className={DATE_INPUT}
          />
        </div>
        {pastStart && (
          <CycleMomentQuestions
            mode="start"
            school={school}
            value={startAnswer === FORGOTTEN ? null : startAnswer}
            onChange={(m) => setStartAnswer(m as StartMark)}
            forgotten={{
              chosen: startAnswer === FORGOTTEN,
              onChoose: () => setStartAnswer(FORGOTTEN),
            }}
            showWhy={false}
          />
        )}
      </div>
      <div role="group" aria-label={t('cycleAnalytics.ended', 'Ended')} className="space-y-3">
        <div>
          <label className="text-white/75 text-xs font-bold" htmlFor="past-end">
            {t('cycleAnalytics.ended', 'Ended')}
          </label>
          <input
            id="past-end"
            type="date"
            value={pastEnd}
            max={today}
            onChange={(e) => {
              setPastEnd(e.target.value);
              setEndAnswer(null);
            }}
            className={DATE_INPUT}
          />
        </div>
        {pastEnd && (
          <CycleMomentQuestions
            mode="end"
            school={school}
            value={endAnswer === FORGOTTEN ? null : endAnswer}
            onChange={(m) => setEndAnswer(m as EndMark)}
            forgotten={{
              chosen: endAnswer === FORGOTTEN,
              onChoose: () => setEndAnswer(FORGOTTEN),
            }}
            showWhy={false}
          />
        )}
      </div>
      {(pastStart || pastEnd) && <MomentWhy />}
      <button
        className={`${BTN_PRIMARY} w-full`}
        disabled={!isPastPeriodAnswered(period, school) || addPast.isPending}
        onClick={() =>
          addPast.mutate(pastPeriodRequest(period, chosenSchool), {
            onSuccess: () => setPastOpen(false),
            onError: (e) => {
              if (e instanceof OfflineQueuedError) setPastOpen(false);
            },
          })
        }
      >
        {addPast.isPending ? (
          <span className="loading loading-spinner loading-xs" />
        ) : (
          t('cycleAnalytics.addToMyHistory', 'Add to my history')
        )}
      </button>
      <p className="text-white/70 text-[10px] text-center">
        {t(
          'cycleAnalytics.addPastPeriodsNote',
          'Add your last 3–6 periods and the predictions become genuinely yours.'
        )}
      </p>
    </>
  );
}
