import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import { OfflineQueuedError } from '../../utils/syncOutbox.js';
import { getHijriDate } from '../../utils/islamicCalendar.js';
import { FlowerIcon } from '../icons/IslamicIcons.js';
import { BTN_PRIMARY, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { useFastingLog, useUpsertFastingLog } from '../../hooks/useFasting.js';
import type { StartMark } from '../../hooks/useCycle.js';
import { BACKDROP, CHIP, CHIP_IDLE, CHIP_PINK, DIALOG, NOTE } from './rayhanahShared.js';
import CycleDayPicker from './CycleDayPicker.js';
import CycleMomentQuestions, { YesNo, isMarkComplete } from './CycleMomentQuestions.js';
import type { RayhanahPage } from './useRayhanahPage.js';

type School = 'hanafi' | 'majority';

/** "My period started": her school first when she never chose one, then the day and the prayer.
 * Mounted only while it is open, so each time starts with fresh questions. */
export default function RayhanahStartDialog({ page }: { page: RayhanahPage }) {
  const { t } = useTranslation();
  const { today, summary, startCycle, setStartOpen, startDate, setStartDate } = page;
  const { startType, setStartType, startMark, setStartMark } = page;

  // Asked once and with no default: it decides the longest days and the questions below.
  const askSchool = summary?.madhabChosen === false;
  const [school, setSchool] = useState<School | null>(null);
  const [schoolDone, setSchoolDone] = useState(!askSchool);
  const madhab: School = school ?? summary?.madhab ?? 'majority';

  // It began after Maghrib: the fast of that day had ended by then, so only she knows whether it
  // was completed. Asked for a day of Ramadan or a fast she had planned, unless it is settled.
  const { data: fast } = useFastingLog(startDate);
  const saveFast = useUpsertFastingLog();
  const [keptFast, setKeptFast] = useState<boolean | null>(null);
  const afterMaghrib = startMark?.slot === 'maghrib' || startMark?.slot === 'isha';
  const inRamadan = !!startDate && getHijriDate(new Date(`${startDate}T12:00:00`))?.month === 9;
  const askFast = afterMaghrib && (fast ? fast.status === 'intended' : inRamadan);

  const close = () => setStartOpen(false);
  const begin = () => {
    const saved = () => {
      if (askFast && keptFast !== null)
        saveFast.mutate({
          date: startDate,
          category: fast?.category ?? 'ramadan',
          ...(fast?.voluntaryKind ? { voluntaryKind: fast.voluntaryKind } : {}),
          ...(fast?.vowId ? { vowId: fast.vowId } : {}),
          ...(fast?.hijri ? { hijri: fast.hijri } : {}),
          status: keptFast ? 'completed' : 'broken',
        });
      close();
    };
    startCycle.mutate(
      {
        date: startDate,
        type: startType,
        startMark: startMark ?? undefined,
        ...(askSchool && school ? { madhab: school } : {}),
      },
      {
        onSuccess: saved,
        // Saved on the device; it syncs when back online.
        onError: (e) => {
          if (e instanceof OfflineQueuedError) saved();
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={BACKDROP}
      onClick={close}
    >
      <motion.div
        initial={{ scale: 0.95, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
        className={`${DIALOG} border-brand-pink/40 max-h-[90vh] overflow-y-auto`}
        role="dialog"
        aria-label={t('rayhanah.logTheStart', 'Log the start')}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-white font-bold text-xl flex items-center gap-2">
          <FlowerIcon className="w-6 h-6 text-brand-pink" />
          {t('rayhanah.logTheStart', 'Log the start')}
        </h3>
        {!schoolDone ? (
          <>
            <p className="font-display text-lg font-bold text-white">
              {t('rayhanah.school.ask', 'Which school do you follow?')}
            </p>
            <p className={NOTE}>
              {t(
                'rayhanah.school.why',
                'It decides the longest number of days, and what we ask about the first and last day.'
              )}
            </p>
            <div
              role="radiogroup"
              aria-label={t('rayhanah.school.ask', 'Which school do you follow?')}
              className="space-y-2"
            >
              {(['hanafi', 'majority'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={school === m}
                  data-testid={`school-${m}`}
                  onClick={() => setSchool(m)}
                  className={`block w-full rounded-control border p-3 text-left transition-colors ${school === m ? OPTION_ON : OPTION_OFF}`}
                >
                  <span className="block text-sm font-bold">
                    {m === 'hanafi'
                      ? t('rayhanah.madhabHanafi', 'Ḥanafī')
                      : t('rayhanah.madhabMajority', 'Majority')}
                  </span>
                  <span className="block text-xs text-white/70 mt-0.5 leading-relaxed">
                    {m === 'hanafi'
                      ? t('rayhanah.school.hanafiNote', 'The longest is 10 days')
                      : t(
                          'rayhanah.school.majorityNote',
                          'Shāfiʿī, Ḥanbalī, Mālikī: the longest is 15 days'
                        )}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`${BTN_PRIMARY} w-full`}
              disabled={school === null}
              onClick={() => setSchoolDone(true)}
            >
              {t('rayhanah.school.continue', 'Continue')}
            </button>
            <p className="text-white/70 text-[11px] text-center leading-relaxed">
              {t('rayhanah.school.later', 'You can change this later in Rayhanah settings.')}
            </p>
          </>
        ) : (
          <>
            <CycleDayPicker
              id="cycle-start-date"
              label={t('rayhanah.startDayLabel', 'Which day did it start?')}
              dateLabel={t('rayhanah.startDate', 'Start date')}
              today={today}
              value={startDate}
              onChange={(d) => {
                setStartDate(d);
                setKeptFast(null);
              }}
            />
            <div className="flex gap-2">
              {(['hayd', 'nifas'] as const).map((item) => (
                <button
                  key={item}
                  aria-pressed={startType === item}
                  className={`flex-1 justify-center ${CHIP} rounded-control py-2 ${startType === item ? CHIP_PINK : CHIP_IDLE}`}
                  onClick={() => setStartType(item)}
                >
                  {item === 'hayd'
                    ? t('rayhanah.periodHayd', 'Period (hayd)')
                    : t('rayhanah.postNatal', 'Post-natal (nifās)')}
                </button>
              ))}
            </div>
            <CycleMomentQuestions
              mode="start"
              school={madhab}
              value={startMark}
              onChange={(m) => setStartMark(m as StartMark)}
            />
            {askFast && (
              <YesNo
                name="kept-fast"
                label={t(
                  'rayhanah.moment.keptFast',
                  'The fast of this day had ended by then. Did you complete it?'
                )}
                value={keptFast}
                onChange={setKeptFast}
              />
            )}
            <button
              className={`${BTN_PRIMARY} w-full`}
              disabled={
                startCycle.isPending ||
                !startDate ||
                !isMarkComplete('start', madhab, startMark) ||
                (askFast && keptFast === null)
              }
              onClick={begin}
            >
              {startCycle.isPending ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                t('rayhanah.beginRayhanahDays', 'Begin Rayhanah days')
              )}
            </button>
            <p className="text-white/70 text-[11px] text-center leading-relaxed">
              {t(
                'rayhanah.startModalFooter',
                'Salat and fasting pause automatically. Your Noor continues from dhikr, Quran and ṣalawāt.'
              )}
            </p>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
