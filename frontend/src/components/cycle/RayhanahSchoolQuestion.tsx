import { useTranslation } from 'react-i18next';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import { BTN_PRIMARY, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { NOTE } from './rayhanahShared.js';

export type School = 'hanafi' | 'majority';

/** "Which school do you follow?", asked once and with no default, before the first period she
 * logs: it decides the longest days and the questions about the first and last day. */
export default function RayhanahSchoolQuestion({
  school,
  setSchool,
  onContinue,
}: {
  school: School | null;
  setSchool: (school: School) => void;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  return (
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
        onClick={onContinue}
      >
        {t('rayhanah.school.continue', 'Continue')}
      </button>
      <p className="text-white/70 text-[11px] text-center leading-relaxed">
        {discreet
          ? t('rayhanah.school.laterWellness', 'You can change this later in Wellness settings.')
          : t('rayhanah.school.later', 'You can change this later in Rayhanah settings.')}
      </p>
    </>
  );
}
