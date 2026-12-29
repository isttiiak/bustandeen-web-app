import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import { CalendarDaysIcon, MapIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, SECTION_TITLE } from '../bustanStyles.js';
import { MosqueIcon } from '../icons/IslamicIcons.js';
import { translateSalatName } from '@bustandeen/core';
import { PRAYER_ORDER } from '../../utils/musafir.js';
import { FIELD, LABEL, chip } from './musafirShared.js';
import JourneyFields from './JourneyFields.js';
import { type MusafirPage } from './useMusafirPage.js';

export default function MusafirForm({ page }: { page: MusafirPage }) {
  const { t } = useTranslation();
  const {
    formOpen,
    setFormOpen,
    today,
    minStartDate,
    startDate,
    setStartDate,
    startAfter,
    setStartAfter,
    destination,
    setDestination,
    plannedStay,
    setPlannedStay,
    submitForm,
    musafir,
  } = page;

  return (
    <AnimatePresence>
      {formOpen && musafir && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className={`${CARD} p-5 space-y-5`}>
            <h3 className={SECTION_TITLE}>
              <MapIcon className="w-5 h-5 text-brand-gold" aria-hidden />
              {t('musafir.editTitle', 'Your journey')}
            </h3>

            <div>
              <label className="block">
                <span className={LABEL}>
                  <CalendarDaysIcon className="w-4 h-4 text-brand-gold" aria-hidden />
                  {t('musafir.startDateLabel', 'When did you set out?')}
                </span>
                <input
                  type="date"
                  value={startDate}
                  max={today}
                  min={minStartDate}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v && v <= today && v >= minStartDate) setStartDate(v);
                  }}
                  className={FIELD}
                />
              </label>
              <p className={`${LABEL} mt-3`}>
                <MosqueIcon className="w-4 h-4 text-brand-gold" aria-hidden />
                {t('musafir.startAfterLabel', 'Last prayer you prayed at home that day')}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {([undefined, ...PRAYER_ORDER] as const).map((p) => (
                  <button
                    key={p ?? 'none'}
                    onClick={() => setStartAfter(p)}
                    aria-pressed={startAfter === p}
                    className={chip(startAfter === p)}
                  >
                    {p
                      ? translateSalatName(p, p, t)
                      : t('musafir.startAfterNone', 'None, left before Fajr')}
                  </button>
                ))}
              </div>
              <p className="text-white/65 text-[11px] mt-1.5 leading-relaxed">
                {startAfter
                  ? t(
                      'musafir.startAfterHint',
                      'Shortening starts with the prayer after {{prayer}}.',
                      { prayer: translateSalatName(startAfter, startAfter, t) }
                    )
                  : t(
                      'musafir.startAfterHintNone',
                      'Every prayer of that day counts as a travel prayer.'
                    )}
              </p>
            </div>

            <JourneyFields
              destination={destination}
              onDestination={setDestination}
              stay={plannedStay}
              onStay={setPlannedStay}
              school={musafir?.school ?? 'majority'}
              travelling
            />

            <div className="flex gap-2">
              <button onClick={submitForm} className={`${BTN_PRIMARY} flex-1 !py-3`}>
                {t('musafir.save', 'Save')}
              </button>
              <button onClick={() => setFormOpen(false)} className={BTN_SECONDARY}>
                {t('musafir.cancel', 'Cancel')}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
