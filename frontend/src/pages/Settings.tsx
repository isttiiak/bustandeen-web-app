import { Link, Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ChevronRightIcon,
  EnvelopeIcon,
  HomeIcon,
  MapPinIcon,
  MoonIcon,
  SwatchIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { UserAvatar } from '../components/icons/AvatarGlyphs.js';
import { LeafIcon, TasbihIcon } from '../components/icons/IslamicIcons.js';
import { LanguageRow, MusafirRows } from '../components/settings/EverydayRows.js';
import { FeatureTiles } from '../components/settings/FeatureTiles.js';
import { usePrivacyParts } from '../components/settings/PrivacySettings.js';
import { readPlaceName } from '../components/settings/savedPlace.js';
import { movedSettingsLink, settingsPath } from '../components/settings/settingsPages.js';
import { LinkRow, SettingsGroup } from '../components/settings/settingsParts.js';
import { useSignInNav } from '../components/SignInSheet.js';
import { useAnalyticsConsent } from '../hooks/useAnalyticsConsent.js';
import { useMoonSightingRecords } from '../hooks/useMoonSighting.js';
import { useThemeMode } from '../hooks/useThemeMode.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { formatHijriDate, getHijriToday } from '../utils/islamicCalendar.js';
import { placeLabel } from '../utils/placeLabel.js';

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

/** The screen's one arch: who is signed in, or a quiet word for a guest. */
function SettingsArch() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const signIn = useSignInNav();
  return (
    <header className="lg:col-span-2 rounded-arch border border-brand-border bg-gradient-to-b from-hero to-brand-deep shadow-hero px-4 pt-8 pb-3 text-center">
      <h1 className="font-display text-2xl font-bold text-white">{t('settings.title')}</h1>
      {user ? (
        <Link
          to="/profile"
          className="mt-3 flex items-center gap-3 min-h-[52px] rounded-control px-2.5 py-1.5 text-left hover:bg-brand-surface/70 transition-colors"
        >
          <UserAvatar
            photoUrl={user.photoUrl}
            avatarId={user.avatarId}
            name={user.displayName ?? user.email}
            className="w-9 h-9 text-sm shrink-0"
          />
          <span className="flex-1 min-w-0">
            <span className="block text-white font-bold text-sm truncate">
              {user.displayName ?? user.email}
            </span>
            <span className="block text-white/75 text-xs">{t('settings.main.profile')}</span>
          </span>
          <ChevronRightIcon className="w-4 h-4 shrink-0 text-white/60" aria-hidden="true" />
        </Link>
      ) : (
        <p className="text-white/75 text-xs mt-1.5 leading-relaxed">
          {t('settings.main.guest')}{' '}
          <button
            onClick={() => signIn('/login')}
            className="min-h-[44px] px-1 font-semibold text-brand-emerald underline underline-offset-2"
          >
            {t('nav.signIn')}
          </button>
        </p>
      )}
    </header>
  );
}

/** The main list: what is changed often sits here, the rest is one tap away. */
export default function Settings() {
  const { t, i18n } = useTranslation();
  const { hash } = useLocation();
  const user = useAuthStore((s) => s.user);
  const [theme] = useThemeMode();
  const homeSpecial = useUiStore((s) => s.homeSpecialLayout);
  const consent = useAnalyticsConsent();
  const privacy = usePrivacyParts();
  // Subscribed so the date redraws when a newer list arrives
  useMoonSightingRecords();

  const moved = movedSettingsLink(hash);
  if (moved) return <Navigate to={moved} replace />;

  const place = readPlaceName();
  const hijri = getHijriToday();
  const visitsOnly = privacy.visits && !privacy.emails;

  return (
    <AnimatedBackground variant="dark">
      <div className="px-4 pt-3 pb-16 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-2xl lg:max-w-[980px] grid gap-5 lg:grid-cols-2 lg:items-start">
          <SettingsArch />

          <div className="grid gap-5 min-w-0">
            <SettingsGroup title={t('settings.main.everyday')}>
              <LanguageRow />
              <LinkRow
                to={settingsPath('location')}
                Icon={MapPinIcon}
                title={t('settings.prayerLocation')}
                value={place ? placeLabel(place, i18n.language) : t('settings.main.notSet')}
              />
              <MusafirRows />
            </SettingsGroup>

            <SettingsGroup title={t('settings.main.app')}>
              <LinkRow
                to={settingsPath('look')}
                Icon={SwatchIcon}
                tone="text-brand-gold"
                title={t('settings.main.look')}
                value={t(THEME_KEY[theme])}
              />
              <LinkRow
                to={settingsPath('home')}
                Icon={HomeIcon}
                title={t('settings.homeSection')}
                value={t(HOME_KEY[homeSpecial])}
              />
              <LinkRow
                to={settingsPath('dates')}
                Icon={MoonIcon}
                tone="text-brand-gold"
                title={t('settings.main.dates')}
                {...(hijri && { value: formatHijriDate(hijri) })}
              />
              {user && (
                <LinkRow
                  to="/welcome"
                  Icon={LeafIcon}
                  title={t('settings.setupAgain')}
                  detail={t('settings.setupAgainDetail')}
                />
              )}
            </SettingsGroup>
          </div>

          <div className="grid gap-5 min-w-0">
            <SettingsGroup title={t('settings.main.parts')}>
              <FeatureTiles />
              {user && (
                <LinkRow
                  to={settingsPath('zikr-library')}
                  Icon={TasbihIcon}
                  title={t('settings.zikrLibrary')}
                  detail={t('settings.zikrLibrarySubtitle')}
                />
              )}
            </SettingsGroup>

            {(user || privacy.titleKey) && (
              <SettingsGroup title={t('settings.main.data')}>
                {user && (
                  <>
                    <LinkRow
                      to={settingsPath('backup')}
                      Icon={ArrowDownTrayIcon}
                      title={t('settings.main.backup')}
                      detail={t('settings.main.backupDetail')}
                    />
                    <LinkRow
                      to={settingsPath('fresh-start')}
                      Icon={ArrowPathIcon}
                      title={t('freshStart.title')}
                      detail={t('settings.main.freshStartDetail')}
                    />
                  </>
                )}
                {privacy.titleKey && (
                  <LinkRow
                    to={settingsPath('privacy')}
                    Icon={EnvelopeIcon}
                    title={t(privacy.titleKey)}
                    {...(visitsOnly && {
                      value: t(consent === 'granted' ? 'settings.main.on' : 'settings.main.off'),
                    })}
                  />
                )}
              </SettingsGroup>
            )}

            {user && (
              <SettingsGroup>
                <LinkRow
                  to={settingsPath('erase')}
                  Icon={TrashIcon}
                  title={t('settings.main.erase')}
                  danger
                />
              </SettingsGroup>
            )}
          </div>
        </div>
      </div>
    </AnimatedBackground>
  );
}
