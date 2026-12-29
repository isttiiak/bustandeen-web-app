import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon, ClockIcon } from '@heroicons/react/24/outline';
import { AsrIcon, MosqueIcon } from '../icons/IslamicIcons.js';
import { CARD, OPTION_OFF, OPTION_ON, SECTION_TITLE } from '../bustanStyles.js';
import { useSalatDebt, useSetSalatDebtCounting } from '../../hooks/useSalatLog.js';
import {
  ASR_MADHABS,
  CALC_METHODS,
  formatTime,
  type AsrMadhab,
  type CalculationMethodId,
} from '@bustandeen/core';

/** Onboarding's "Your prayer times" step: the ʿAṣr school, the calculation method (both saved
 * on Next by the page) and "Count kaza debt" (WEB-04), saved on the tap. */
export default function OnboardingPrayerStep({
  madhab,
  setMadhab,
  method,
  setMethod,
  asrTimes,
  usualLabel,
  regionAsr,
  regionMethod,
}: {
  madhab: AsrMadhab;
  setMadhab: (m: AsrMadhab) => void;
  method: CalculationMethodId;
  setMethod: (m: CalculationMethodId) => void;
  asrTimes: Record<AsrMadhab, Date> | null;
  usualLabel: string | null;
  regionAsr: AsrMadhab;
  regionMethod: CalculationMethodId;
}) {
  const { t } = useTranslation();
  // The account's own value until the person picks; on by default (and for every older account).
  const { data: debt } = useSalatDebt();
  const setCounting = useSetSalatDebtCounting();
  const [countPick, setCountPick] = useState<boolean | null>(null);
  const countKaza = countPick ?? debt?.counting !== false;
  const pickCounting = (on: boolean) => {
    if (on === countKaza) return;
    setCountPick(on);
    setCounting.mutate(on, {
      onError: () => setCountPick(null),
    });
  };

  return (
    <div className="space-y-4">
      <section className={`${CARD} p-5`}>
        <h2 className={SECTION_TITLE}>
          <AsrIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
          {t('salatSettings.asrTitle', 'ʿAṣr timing (madhab)')}
        </h2>
        <p className="text-white/70 text-xs mt-1 leading-relaxed">
          {t(
            'onboarding.asrDesc',
            'The schools differ on when ʿAṣr begins, and Ẓuhr lasts until it does. Choose the one you follow.'
          )}
        </p>
        <div className="mt-3 space-y-2.5" role="radiogroup">
          {ASR_MADHABS.map((m) => {
            const active = madhab === m.id;
            const time = asrTimes ? formatTime(asrTimes[m.id]) : null;
            return (
              <button
                key={m.id}
                role="radio"
                aria-checked={active}
                onClick={() => setMadhab(m.id)}
                className={`w-full text-left p-3.5 rounded-control border transition-colors ${active ? OPTION_ON : OPTION_OFF}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">
                    {m.id === 'hanafi'
                      ? t('onboarding.asrHanafi', 'Ḥanafī')
                      : t('onboarding.asrStandard', 'Shāfiʿī, Mālikī, Ḥanbalī')}
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {usualLabel && m.id === regionAsr && (
                      <span className="text-[10px] font-semibold text-brand-gold border border-brand-gold/40 rounded-full px-2 py-0.5">
                        {usualLabel}
                      </span>
                    )}
                    {active && (
                      <CheckIcon className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
                    )}
                  </span>
                </span>
                <span className="block text-white/70 text-xs mt-1 leading-relaxed">
                  {m.id === 'hanafi'
                    ? t(
                        'onboarding.asrHanafiDetail',
                        "ʿAṣr when an object's shadow is twice its length."
                      )
                    : t(
                        'onboarding.asrStandardDetail',
                        "ʿAṣr when an object's shadow equals its length."
                      )}
                </span>
                {time && (
                  <span className="block text-white text-xs font-semibold mt-1.5 tabular-nums">
                    {t('onboarding.asrToday', 'ʿAṣr today: {{time}}', { time })}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className={SECTION_TITLE}>
          <MosqueIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
          {t('salatSettings.calcMethodTitle', 'Calculation method')}
        </h2>
        <p className="text-white/70 text-xs mt-1 leading-relaxed">
          {t(
            'onboarding.methodDesc',
            'Sets Fajr and ʿIshāʾ. If your times feel off from your mosque, change it later in Prayer time settings.'
          )}
        </p>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as CalculationMethodId)}
          aria-label={t('salatSettings.calcMethodTitle', 'Calculation method')}
          className="select select-bordered w-full mt-3 bg-shade/30 border-brand-border text-white text-sm rounded-control"
        >
          {CALC_METHODS.map((m) => (
            <option key={m.id} value={m.id} className="bg-brand-deep text-white">
              {m.label}
              {usualLabel && m.id === regionMethod ? ` · ${usualLabel}` : ''}
            </option>
          ))}
        </select>
      </section>

      <section className={`${CARD} p-5`}>
        <h2 className={SECTION_TITLE}>
          <ClockIcon className="w-5 h-5 text-brand-emerald" aria-hidden="true" />
          {t('salatTracker.kazaCountingLabel', 'Count kaza debt')}
        </h2>
        <p className="text-white/70 text-xs mt-1 leading-relaxed">
          {t(
            'onboarding.kazaDesc',
            'Should the app keep count of prayers you have not logged? You can change this any time on the Prayer Tracker page.'
          )}
        </p>
        <div className="mt-3 space-y-2.5" role="radiogroup">
          {([true, false] as const).map((on) => {
            const active = countKaza === on;
            return (
              <button
                key={String(on)}
                role="radio"
                aria-checked={active}
                onClick={() => pickCounting(on)}
                className={`w-full text-left p-3.5 rounded-control border transition-colors ${active ? OPTION_ON : OPTION_OFF}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">
                    {on
                      ? t('onboarding.kazaOn', 'Count it for me')
                      : t('onboarding.kazaOff', 'I will mark it myself')}
                  </span>
                  {active && (
                    <CheckIcon className="w-4 h-4 text-brand-emerald shrink-0" aria-hidden="true" />
                  )}
                </span>
                <span className="block text-white/70 text-xs mt-1 leading-relaxed">
                  {on
                    ? t(
                        'salatTracker.kazaCountingOnHint',
                        'A prayer not logged by the end of its day is counted as owed. You can change it in one tap.'
                      )
                    : t(
                        'salatTracker.kazaCountingOffHint',
                        'Nothing is counted for you. A prayer you do not log stays open until you mark it.'
                      )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
