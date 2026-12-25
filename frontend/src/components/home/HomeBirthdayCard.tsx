import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { LeafIcon } from '../icons/IslamicIcons.js';
import { useBirthday } from '../../hooks/useBirthday.js';
import { useUiStore } from '../../store/useUiStore.js';

/** One quiet card on the person's birth date, with its own way out. No greeting, no party. */
export function HomeBirthdayCard() {
  const { t } = useTranslation();
  const { birthday } = useBirthday();
  const reminder = useUiStore((s) => s.birthdayReminder);
  const setReminder = useUiStore((s) => s.setBirthdayReminder);
  if (!reminder || !birthday?.isToday) return null;

  const turnOff = () => {
    setReminder(false);
    toast(t('birthday.offToast', 'Turned off. You can turn it on again in Profile.'));
  };

  return (
    <div
      data-testid="birthday-card"
      className="mb-4 rounded-card border border-brand-border bg-brand-deep shadow-elev-1"
    >
      <Link
        to="/birthday"
        className="flex items-center gap-3 px-4 py-3 rounded-card hover:bg-brand-surface/50 transition-colors"
      >
        <LeafIcon className="w-6 h-6 shrink-0 text-brand-gold" />
        <div className="min-w-0 flex-1">
          <p className="text-white font-bold text-sm leading-tight">
            {t('birthday.title', 'Another year of life, alhamdulillah')}
          </p>
          <p className="text-white/70 text-xs leading-snug mt-0.5">
            {t('birthday.homeSub', 'Give thanks, and plan one good deed')}
          </p>
        </div>
        <ChevronRightIcon className="w-4 h-4 shrink-0 text-white/60" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={turnOff}
        className="block w-full min-h-[44px] border-t border-brand-border/70 px-4 text-xs font-semibold text-white/70 hover:text-white transition-colors"
      >
        {t('birthday.off', 'Turn off this reminder')}
      </button>
    </div>
  );
}
