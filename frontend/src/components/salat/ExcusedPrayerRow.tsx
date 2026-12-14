import { useTranslation } from 'react-i18next';
import { useExcusedLook } from '../../hooks/useExcusedLook.js';
import { translateSalatName } from '@bustandeen/core';

/** A prayer Rayhanah excuses, in place of its card: a flower and nothing to log. */
export default function ExcusedPrayerRow({ id, name }: { id: string; name: string }) {
  const { t } = useTranslation();
  const look = useExcusedLook();
  return (
    <div
      data-testid={`excused-prayer-${id}`}
      className={`rounded-card ${look.panel} shadow-elev-1 px-4 py-3 flex items-center gap-3`}
    >
      <look.Icon className={`w-6 h-6 ${look.text} shrink-0`} />
      <div className="min-w-0">
        <p className="text-white font-bold text-sm">{translateSalatName(id, name, t)}</p>
        <p className="text-white/70 text-xs">
          {look.discreet
            ? t('salatTracker.excusedPrayerNotePlain', 'Excused: nothing to log.')
            : t(
                'salatTracker.excusedPrayerNote',
                'Excused: not owed because of your Rayhanah days. Nothing to log.'
              )}
        </p>
      </div>
    </div>
  );
}
