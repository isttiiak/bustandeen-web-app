import { useTranslation } from 'react-i18next';
import { useUiStore } from '../store/useUiStore.js';
import Switch from './Switch.js';

/** Flowers on the prayer calendar for her excused days. Off at first: they read as full days,
 * so the calendar can be shown or shared. In the Salat settings and the Rayhanah settings. */
export default function CalendarFlowersToggle({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const on = useUiStore((s) => s.salatCalendarFlowers);
  const setOn = useUiStore((s) => s.setSalatCalendarFlowers);
  return (
    <label className={`flex items-start justify-between gap-3 cursor-pointer ${className}`}>
      <span>
        <span className="block text-white/80 text-xs font-bold">
          {t('rayhanah.calendarFlowers', 'Rayhanah days on the prayer calendar')}
        </span>
        <span className="block text-white/70 text-[11px] leading-relaxed mt-0.5">
          {t(
            'rayhanah.calendarFlowersHint',
            'On: your excused days show a flower in Salat Analytics. Off: they look like full days, so you can show or share the calendar. Your statistics stay the same. Discreet mode always hides the flowers.'
          )}
        </span>
      </span>
      <Switch
        size="sm"
        className="mt-0.5"
        checked={on}
        onChange={(e) => setOn(e.target.checked)}
        aria-label={t('rayhanah.calendarFlowers', 'Rayhanah days on the prayer calendar')}
      />
    </label>
  );
}
