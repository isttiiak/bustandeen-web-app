import { useTranslation } from 'react-i18next';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { QASR_DISTANCE_KM, schoolMeta, type MusafirSchool } from '../../utils/musafir.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { placeLabel } from '../../utils/placeLabel.js';
import { FIELD, LABEL } from './musafirShared.js';
import StayPicker from './StayPicker.js';
import { useDestinationDistance } from './useDestinationDistance.js';

/** Where the journey goes and how long the person stays there. Both may be left out. */
export default function JourneyFields({
  destination,
  onDestination,
  stay,
  onStay,
  school,
  travelling,
}: {
  destination: string;
  onDestination: (value: string) => void;
  stay: number;
  onStay: (days: number) => void;
  school: MusafirSchool;
  /** The journey is already on: distances count from where it began. */
  travelling: boolean;
}) {
  const { t, i18n } = useTranslation();
  const distance = useDestinationDistance(destination, travelling);
  return (
    <div className="space-y-4">
      <label className="block">
        <span className={LABEL}>
          <MapPinIcon className="w-4 h-4 text-brand-gold" aria-hidden />
          {t('musafir.destinationLabel', 'Destination (optional)')}
        </span>
        <input
          value={destination}
          maxLength={60}
          onChange={(e) => onDestination(e.target.value)}
          placeholder={t(
            'musafir.destinationPlaceholder',
            'e.g. Makkah, Sylhet, grandma’s village'
          )}
          className={FIELD}
        />
      </label>
      {distance && (
        <p className="!mt-2 text-white/75 text-xs leading-relaxed" role="status">
          {t(
            'musafir.distanceLine',
            '{{place}} is about {{km}} km away in a straight line. In the view you follow, travel starts at about {{limit}} km.',
            {
              place: placeLabel(distance.name, i18n.language),
              km: formatLocaleNumber(distance.km),
              limit: formatLocaleNumber(QASR_DISTANCE_KM[school]),
            }
          )}{' '}
          {distance.km < QASR_DISTANCE_KM[school] &&
            t(
              'musafir.distanceShort',
              'What counts is the road you take, which is longer: check it before you shorten.'
            )}
        </p>
      )}
      <div>
        <StayPicker days={stay} onChange={onStay} />
        <p className="text-white/75 text-xs mt-1.5 leading-relaxed">
          {stay >= schoolMeta(school).residentAfterDays
            ? t(
                'musafir.stayHintResident',
                'In this view that makes you a resident on arrival. Shorten on the road, then tap “I’ve arrived” when you get there.'
              )
            : t(
                'musafir.stayHint',
                'Decides whether you become a resident on arrival (4+ days majority, 15+ Ḥanafī).'
              )}
        </p>
      </div>
    </div>
  );
}
