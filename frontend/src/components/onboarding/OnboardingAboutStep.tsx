import { useTranslation } from 'react-i18next';
import { CARD, OPTION_OFF, OPTION_ON } from '../bustanStyles.js';

/** Onboarding's "brother or sister" step. Optional: the page saves the pick on Next,
 * and Next without one goes on. */
export default function OnboardingAboutStep({
  value,
  onPick,
}: {
  value: 'male' | 'female' | null;
  onPick: (g: 'male' | 'female') => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={`${CARD} p-5 flex gap-3`}
      role="radiogroup"
      aria-label={t('onboarding.aboutTitle', 'Are you a brother or a sister?')}
    >
      {(['male', 'female'] as const).map((g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={value === g}
          onClick={() => onPick(g)}
          className={`flex-1 min-h-[48px] rounded-control text-sm font-semibold border transition-colors ${
            value === g ? OPTION_ON : OPTION_OFF
          }`}
        >
          {g === 'male' ? t('genderGate.brother', 'Brother') : t('genderGate.sister', 'Sister')}
        </button>
      ))}
    </div>
  );
}
