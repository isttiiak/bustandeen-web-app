import { useTranslation } from 'react-i18next';
import { useDiscreet } from '../hooks/useDiscreet.js';
import { useUiStore } from '../store/useUiStore.js';
import Switch from './Switch.js';

/** Flowers on the prayer calendar for her excused days. Off at first: they read as full days,
 * so the calendar can be shown or shared. Only in the Rayhanah settings: its
 * name mentions Rayhanah, and Prayer Tracker settings may be open in front of others. */
export default function CalendarFlowersToggle({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const on = useUiStore((s) => s.salatCalendarFlowers);
  const setOn = useUiStore((s) => s.setSalatCalendarFlowers);
  return (
    <label className={`flex items-start justify-between gap-3 cursor-pointer ${className}`}>
      <span className="flex-1 min-w-0">
        <span className="block text-white text-sm font-semibold">
          {discreet
            ? t('rayhanah.calendarFlowersWellness', 'Excused days on the prayer calendar')
            : t('rayhanah.calendarFlowers', 'Rayhanah days on the prayer calendar')}
        </span>
        <span className="block text-white/75 text-[13px] leading-relaxed mt-1">
          {t(
            'rayhanah.calendarFlowersHint',
            'On: your excused days show a flower in Prayer Analytics. Off: they look like full days, so you can show or share the calendar. Your statistics stay the same.'
          )}
        </span>
        {/* Why a flower may not show although this is on: said here, where she looks for it. */}
        {discreet ? (
          <span className="block mt-2 rounded-control border border-brand-gold/40 bg-brand-gold/10 px-3 py-2 text-brand-gold text-[13px] font-semibold leading-relaxed">
            {t(
              'rayhanah.calendarFlowersDiscreetOn',
              'Discreet mode is on, so flowers stay hidden even if you turn this on. Turn discreet mode off to see them.'
            )}
          </span>
        ) : (
          <span className="block text-white/75 text-[13px] leading-relaxed mt-1">
            {t(
              'rayhanah.calendarFlowersDiscreetOff',
              'Discreet mode always hides the flowers, even when this is on.'
            )}
          </span>
        )}
      </span>
      <Switch
        size="sm"
        className="mt-0.5"
        checked={on}
        onChange={(e) => setOn(e.target.checked)}
        aria-label={
          discreet
            ? t('rayhanah.calendarFlowersWellness', 'Excused days on the prayer calendar')
            : t('rayhanah.calendarFlowers', 'Rayhanah days on the prayer calendar')
        }
      />
    </label>
  );
}
