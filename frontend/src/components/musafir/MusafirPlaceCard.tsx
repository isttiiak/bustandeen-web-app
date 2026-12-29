import { useTranslation } from 'react-i18next';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from '../bustanStyles.js';
import { placeLabel } from '../../utils/placeLabel.js';
import { forgetHomePlace, placeChangedOnJourney, restoreHomePlace } from '../../utils/musafir.js';
import { useUiStore } from '../../store/useUiStore.js';

/** Back home, but prayer times still follow the place of the journey: one tap sets them back. */
export default function MusafirPlaceCard() {
  const { t, i18n } = useTranslation();
  const changed = placeChangedOnJourney();
  if (!changed) return null;
  const name = (n: string | undefined) =>
    n ? placeLabel(n, i18n.language) : t('musafir.placeUnnamed', 'the place you left from');
  const home = name(changed.home.name);
  return (
    <div className={`${CARD} p-4`}>
      <p className="text-white/85 text-sm leading-relaxed flex gap-2">
        <MapPinIcon className="w-5 h-5 shrink-0 text-brand-gold" aria-hidden />
        <span>
          {changed.now.name
            ? t(
                'musafir.placeStillAway',
                'Your prayer times still follow {{place}}. Use {{home}} again?',
                { place: name(changed.now.name), home }
              )
            : t(
                'musafir.placeStillAwayNoName',
                'Your prayer times still follow the place you travelled to. Use {{home}} again?',
                { home }
              )}
        </span>
      </p>
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          onClick={() => {
            restoreHomePlace();
            // Every open screen reads its times again.
            useUiStore.getState().reloadFromStorage(true);
          }}
          className={BTN_PRIMARY}
        >
          {t('musafir.placeUseHome', 'Use {{home}}', { home })}
        </button>
        <button onClick={forgetHomePlace} className={BTN_SECONDARY}>
          {t('musafir.placeKeep', 'Keep it')}
        </button>
      </div>
    </div>
  );
}
