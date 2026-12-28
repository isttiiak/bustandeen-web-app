import { useTranslation } from 'react-i18next';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  EnvelopeIcon,
  HomeIcon,
  MapPinIcon,
  MoonIcon,
  SwatchIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { TasbihIcon } from '../icons/IslamicIcons.js';
import { useAnalyticsConsent } from '../../hooks/useAnalyticsConsent.js';
import { useMoonSightingRecords } from '../../hooks/useMoonSighting.js';
import { useThemeMode } from '../../hooks/useThemeMode.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useUiStore } from '../../store/useUiStore.js';
import { formatHijriDate, getHijriToday } from '../../utils/islamicCalendar.js';
import { placeLabel } from '../../utils/placeLabel.js';
import { usePrivacyParts } from './PrivacySettings.js';
import { readPlaceName } from './savedPlace.js';
import { settingsPath } from './settingsPages.js';
import type { SvgIcon } from './settingsParts.js';

const THEME_KEY = {
  system: 'settings.themeSystem',
  dark: 'settings.themeDark',
  light: 'settings.themeLight',
  daylight: 'settings.themeDaylight',
} as const;
const HOME_KEY = {
  full: 'settings.homeSpecialFull',
  strip: 'settings.homeSpecialStrip',
  pills: 'settings.homeSpecialPills',
} as const;

export interface SettingsRow {
  to: string;
  Icon: SvgIcon;
  tone?: string;
  title: string;
  value?: string;
  detail?: string;
}

/** The rows that open a small page, for the list (phones) and the rail beside it (wide
 * screens). A row that this person cannot use is null or left out. */
export function useSettingsRows() {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [theme] = useThemeMode();
  const homeSpecial = useUiStore((s) => s.homeSpecialLayout);
  const consent = useAnalyticsConsent();
  const privacy = usePrivacyParts();
  // Subscribed so the date redraws when a newer list arrives
  useMoonSightingRecords();
  const place = readPlaceName();
  const hijri = getHijriToday();

  const location: SettingsRow = {
    to: settingsPath('location'),
    Icon: MapPinIcon,
    title: t('settings.prayerLocation'),
    value: place ? placeLabel(place, i18n.language) : t('settings.main.notSet'),
  };
  const app: SettingsRow[] = [
    {
      to: settingsPath('look'),
      Icon: SwatchIcon,
      tone: 'text-brand-gold',
      title: t('settings.main.look'),
      value: t(THEME_KEY[theme]),
    },
    {
      to: settingsPath('home'),
      Icon: HomeIcon,
      title: t('settings.homeSection'),
      value: t(HOME_KEY[homeSpecial]),
    },
    {
      to: settingsPath('dates'),
      Icon: MoonIcon,
      tone: 'text-brand-gold',
      title: t('settings.main.dates'),
      ...(hijri && { value: formatHijriDate(hijri) }),
    },
  ];
  const library: SettingsRow | null = user && {
    to: settingsPath('zikr-library'),
    Icon: TasbihIcon,
    title: t('settings.zikrLibrary'),
    detail: t('settings.zikrLibrarySubtitle'),
  };
  const data: SettingsRow[] = user
    ? [
        {
          to: settingsPath('backup'),
          Icon: ArrowDownTrayIcon,
          title: t('settings.main.backup'),
          detail: t('settings.main.backupDetail'),
        },
        {
          to: settingsPath('fresh-start'),
          Icon: ArrowPathIcon,
          title: t('freshStart.title'),
          detail: t('settings.main.freshStartDetail'),
        },
      ]
    : [];
  if (privacy.titleKey)
    data.push({
      to: settingsPath('privacy'),
      Icon: EnvelopeIcon,
      title: t(privacy.titleKey),
      ...(!privacy.emails && {
        value: t(consent === 'granted' ? 'settings.main.on' : 'settings.main.off'),
      }),
    });
  const erase: SettingsRow | null = user && {
    to: settingsPath('erase'),
    Icon: TrashIcon,
    title: t('settings.main.erase'),
  };
  return { location, app, library, data, erase };
}
