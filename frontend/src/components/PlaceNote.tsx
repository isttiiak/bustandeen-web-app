import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { readSavedPlace } from '../utils/placeClock.js';

/** Asks for the place where a date depends on it. Nothing is blocked: without one the
 *  phone's date is used. Renders nothing once a place is saved. */
export default function PlaceNote() {
  const { t } = useTranslation();
  if (readSavedPlace()) return null;
  return (
    <p className="flex items-start gap-2 px-3 py-2.5 border-t border-brand-border/50 text-white/70 text-xs leading-snug">
      <MapPinIcon className="w-4 h-4 shrink-0 text-brand-gold" aria-hidden="true" />
      <span className="min-w-0">
        {t(
          'placeNote.night',
          "Without your place the app cannot tell when the night begins, so it uses your phone's date."
        )}{' '}
        <Link to="/prayer-times" className="text-brand-emerald font-semibold underline">
          {t('placeNote.add', 'Add your place')}
        </Link>
      </span>
    </p>
  );
}
