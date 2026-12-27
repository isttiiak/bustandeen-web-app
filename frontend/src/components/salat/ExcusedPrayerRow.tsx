import { useTranslation } from 'react-i18next';
import { translateSalatName } from '@bustandeen/core';
import { excusedShownAs, useDiscreet } from '../../hooks/useDiscreet.js';
import { FlowerIcon } from '../icons/IslamicIcons.js';
import { DiscreetDoneRow, DiscreetNotYetRow } from './DiscreetPrayerRow.js';

/** A prayer Rayhanah excuses, in place of its card: a flower and nothing to log. In discreet
 * mode it is an ordinary row, done once its time has begun. */
export default function ExcusedPrayerRow({
  id,
  name,
  date,
}: {
  id: string;
  name: string;
  date: string;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const label = translateSalatName(id, name, t);
  if (discreet)
    return excusedShownAs(id, date, true) === 'completed' ? (
      <DiscreetDoneRow id={id} name={name} />
    ) : (
      <DiscreetNotYetRow id={id} name={name} />
    );
  return (
    <div
      data-testid={`excused-prayer-${id}`}
      className="rounded-card bg-brand-pink/[0.06] border border-brand-pink/30 shadow-elev-1 px-4 py-3 flex items-center gap-3"
    >
      <FlowerIcon className="w-6 h-6 text-brand-pink shrink-0" />
      <div className="min-w-0">
        <p className="text-white font-bold text-sm">{label}</p>
        <p className="text-white/70 text-xs">
          {t(
            'salatTracker.excusedPrayerNote',
            'Excused: not owed because of your Rayhanah days. Nothing to log.'
          )}
        </p>
      </div>
    </div>
  );
}
