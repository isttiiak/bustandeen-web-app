import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { BookOpenIcon, CalendarDaysIcon, ClockIcon } from '@heroicons/react/24/outline';
import {
  CrescentIcon,
  FlowerIcon,
  LeafIcon,
  MosqueIcon,
  TasbihIcon,
} from '../icons/IslamicIcons.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useDiscreet } from '../../hooks/useDiscreet.js';
import type { SvgIcon } from './settingsParts.js';

interface Tile {
  to: string;
  label: string;
  Icon: SvgIcon;
  tone: string;
}

/** Shortcuts to each part's own settings (hooks/useSettingsLink.ts opens them there). */
export function FeatureTiles() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const discreet = useDiscreet();
  const tiles: Tile[] = [
    {
      to: '/prayer-times',
      label: t('settings.main.partPrayerTimes'),
      Icon: ClockIcon,
      tone: 'text-brand-emerald',
    },
    {
      to: '/salat',
      label: t('settings.erase.group.salat'),
      Icon: MosqueIcon,
      tone: 'text-brand-info',
    },
    {
      to: '/quran',
      label: t('settings.erase.group.quran'),
      Icon: BookOpenIcon,
      tone: 'text-brand-emerald',
    },
    {
      to: '/zikr',
      label: t('settings.erase.group.zikr'),
      Icon: TasbihIcon,
      tone: 'text-brand-emerald',
    },
  ];
  // The fasting settings are all about a saved record.
  if (user)
    tiles.push({
      to: '/fasting',
      label: t('settings.erase.group.fasting'),
      Icon: CrescentIcon,
      tone: 'text-brand-gold',
    });
  tiles.push({
    to: '/library/calendar',
    label: t('settings.main.partCalendar'),
    Icon: CalendarDaysIcon,
    tone: 'text-brand-gold',
  });
  // Sisters only. In discreet mode neither the name nor the flower shows.
  if (user?.gender === 'female')
    tiles.push({
      to: '/cycle',
      label: discreet ? t('nav.wellness') : t('settings.main.partRayhanah'),
      Icon: discreet ? LeafIcon : FlowerIcon,
      tone: discreet ? 'text-brand-emerald' : 'text-brand-pink',
    });
  return (
    <div className="grid grid-cols-2 gap-2 p-3 lg:grid-cols-3 lg:gap-3 lg:p-5">
      {tiles.map(({ to, label, Icon, tone }) => (
        <Link
          key={to}
          to={`${to}?settings=1`}
          className="flex items-center gap-2.5 min-h-[52px] rounded-control border border-brand-border bg-brand-surface/50 px-3 py-2 text-white text-sm font-bold leading-snug hover:border-brand-emerald/40 hover:bg-brand-surface transition-colors max-lg:[&:last-child:nth-child(odd)]:col-span-2 lg:min-h-[64px] lg:px-4 lg:text-base"
        >
          <Icon className={`w-5 h-5 shrink-0 ${tone}`} aria-hidden="true" />
          <span className="min-w-0">{label}</span>
        </Link>
      ))}
    </div>
  );
}
