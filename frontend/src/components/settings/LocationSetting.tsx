import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { MapPinIcon } from '@heroicons/react/24/outline';
import LocationPicker from '../LocationPicker.js';
import { BTN_PRIMARY, BTN_ROW_DANGER, BTN_SECONDARY, CARD } from '../bustanStyles.js';
import { placeLabel } from '../../utils/placeLabel.js';
import { clearPlace, readPlaceName, savePlace } from './savedPlace.js';

/** The prayer times location: see it, change it, clear it. */
export function LocationSetting() {
  const { t, i18n } = useTranslation();
  const [place, setPlace] = useState(readPlaceName);
  const [changing, setChanging] = useState(false);
  return (
    <section className={`${CARD} p-4 sm:p-5`}>
      <div className="flex items-start gap-3">
        <MapPinIcon className="w-5 h-5 mt-0.5 shrink-0 text-brand-emerald" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-bold break-words">
            {place ? placeLabel(place, i18n.language) : t('settings.main.notSet')}
          </p>
          <p className="text-white/75 text-xs mt-0.5 leading-relaxed">
            {t('settings.main.placeNote')}
          </p>
        </div>
      </div>
      {changing ? (
        <div className="mt-4">
          <LocationPicker
            onLocationChange={(next) => {
              savePlace(next);
              setPlace(readPlaceName());
              setChanging(false);
              toast.success(t('prayerTimeSettings.locationUpdated', 'Location updated'), {
                duration: 1800,
              });
            }}
          />
          <button
            onClick={() => setChanging(false)}
            className={`${BTN_SECONDARY} w-full mt-3 min-h-[44px]`}
          >
            {t('common.cancel')}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => setChanging(true)}
            className={`${BTN_PRIMARY} flex-1 min-h-[44px]`}
          >
            {place ? t('prayerTimes.change', 'Change') : t('prayerTimes.setLocation')}
          </button>
          {place && (
            <button
              onClick={() => {
                clearPlace();
                setPlace(null);
                toast.success(t('settings.toast.locationCleared', 'Saved location cleared.'));
              }}
              className={`${BTN_ROW_DANGER} min-w-[44px] justify-center`}
            >
              {t('settings.clearLocation')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
