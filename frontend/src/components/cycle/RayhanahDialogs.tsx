import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import { CheckIcon } from '@heroicons/react/24/outline';
import { celebrateSmall } from '../../utils/celebrate.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { DropIcon, FlowerIcon } from '../icons/IslamicIcons.js';
import { BTN_PRIMARY } from '../bustanStyles.js';
import { GHUSL_SOURCES, GHUSL_STEPS, NOTE, DIALOG, BACKDROP } from './rayhanahShared.js';
import { Ref } from './RayhanahBits.js';
import RayhanahStartDialog from './RayhanahStartDialog.js';
import CycleDayPicker from './CycleDayPicker.js';
import CycleMomentQuestions, { isMarkComplete } from './CycleMomentQuestions.js';
import { type RayhanahPage } from './useRayhanahPage.js';
import type { EndMark } from '../../hooks/useCycle.js';

export default function RayhanahDialogs({ page }: { page: RayhanahPage }) {
  const { t } = useTranslation();
  const {
    today,
    startOpen,
    endCycle,
    endOpen,
    setEndOpen,
    endOn,
    setEndOn,
    endMark,
    setEndMark,
    handleEndConfirmed,
    summary,
    ghuslOpen,
    setGhuslOpen,
    ghuslPastOwed,
    ghuslChecked,
    setGhuslChecked,
  } = page;

  const school = summary?.madhab ?? 'majority';
  // After her chosen last excused day every prayer is owed anyway: the end of the bleeding changes
  // none, so nothing is asked about it.
  const chosenLast = summary?.active?.lastExcusedDay;
  const askEndMark = !chosenLast || endOn <= chosenLast;

  return createPortal(
    <>
      {/* ── Start modal ──────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {startOpen && <RayhanahStartDialog key="start" page={page} />}
      </AnimatePresence>

      {/* ── End modal: which day, and before or after which prayer it stopped ───── */}
      <AnimatePresence>
        {endOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={BACKDROP}
            onClick={() => setEndOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className={`${DIALOG} border-brand-pink/40 max-h-[90vh] overflow-y-auto`}
              role="dialog"
              aria-label={t('rayhanah.logTheEnd', 'Log the end')}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-white font-bold text-xl flex items-center gap-2">
                <FlowerIcon className="w-6 h-6 text-brand-pink" />
                {t('rayhanah.logTheEnd', 'Log the end')}
              </h3>
              <CycleDayPicker
                id="cycle-end-date"
                label={t('rayhanah.endDayLabel', 'Which day did it stop?')}
                dateLabel={t('rayhanah.endDate', 'End date')}
                today={today}
                min={summary?.active?.startDate}
                value={endOn}
                onChange={setEndOn}
              />
              {askEndMark && (
                <CycleMomentQuestions
                  mode="end"
                  school={school}
                  value={endMark}
                  onChange={(m) => setEndMark(m as EndMark)}
                />
              )}
              <button
                className={`${BTN_PRIMARY} w-full`}
                disabled={
                  endCycle.isPending ||
                  !endOn ||
                  endOn > today ||
                  (!!summary?.active && endOn < summary.active.startDate) ||
                  (askEndMark && !isMarkComplete('end', school, endMark))
                }
                onClick={handleEndConfirmed}
              >
                {endCycle.isPending ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  t('rayhanah.endPeriod', 'My period has ended')
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Ghusl modal ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {ghuslOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={BACKDROP}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className={`${DIALOG} border-brand-emerald/40 max-h-[85vh] overflow-y-auto`}
              role="dialog"
              aria-label={t('rayhanah.welcomeBackToSalat', 'Welcome back to prayer')}
            >
              <h3 className="font-display text-white font-bold text-xl flex items-center gap-2">
                <DropIcon className="w-6 h-6 text-brand-emerald" />
                {t('rayhanah.welcomeBackToSalat', 'Welcome back to prayer')}
              </h3>
              <p className={NOTE}>
                {t('rayhanah.performGhuslIntro', 'Perform ghusl the way the Prophet ﷺ did')} (
                <Ref href="https://sunnah.com/bukhari:248" label="Bukhārī 248" />
                ):
              </p>
              <div className="space-y-1.5">
                {GHUSL_STEPS.map((step, i) => (
                  <button
                    key={step}
                    aria-pressed={!!ghuslChecked[i]}
                    className="w-full flex items-start gap-3 rounded-control border border-brand-border bg-brand-surface/50 px-3 py-2.5 text-left"
                    onClick={() => setGhuslChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
                  >
                    <span
                      className={`w-6 h-6 rounded-full grid place-items-center border text-[11px] font-bold flex-shrink-0 ${ghuslChecked[i] ? 'bg-brand-emerald-dim border-brand-emerald-dim text-on-color' : 'border-brand-border text-white/70'}`}
                    >
                      {ghuslChecked[i] ? (
                        <CheckIcon className="w-3.5 h-3.5" />
                      ) : (
                        formatLocaleNumber(i + 1)
                      )}
                    </span>
                    <span
                      className={`text-xs leading-relaxed ${ghuslChecked[i] ? 'text-white/60 line-through' : 'text-white/85'}`}
                    >
                      {t(`rayhanah.ghuslStep${i}`, step)}
                    </span>
                  </button>
                ))}
              </div>
              {/* Bukhārī 248 describes the Prophet's ﷺ ghusl; these steps come
                  from other hadith, each named with its own. */}
              <p className="text-white/70 text-[11px] leading-relaxed">
                {t('rayhanah.ghuslSourcesIntro', 'Also in these steps')}:{' '}
                {GHUSL_SOURCES.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && '; '}
                    {t(s.forKey, s.forText)} (<Ref href={s.url} label={s.text} />)
                  </span>
                ))}
                .
              </p>
              <p className="text-brand-emerald text-xs leading-relaxed">
                {ghuslPastOwed ? (
                  // Days after her last excused day count, so "no past prayers" would be wrong.
                  t('rayhanah.lastDay.prayNow', "Then pray the prayer of the time you're now in.")
                ) : (
                  <>
                    {t(
                      'rayhanah.prayCurrentTime',
                      "Then pray the prayer of the time you're now in. There are no past prayers to make up"
                    )}{' '}
                    (<Ref href="https://sunnah.com/muslim:335" label="Muslim 335" />
                    ).
                  </>
                )}{' '}
                {t('rayhanah.welcomeBackShort', 'Welcome back')}
              </p>
              <button
                className={`${BTN_PRIMARY} w-full`}
                onClick={() => {
                  setGhuslOpen(false);
                  celebrateSmall();
                }}
              >
                {t('rayhanah.alhamdulillah', 'Alhamdulillah')}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
