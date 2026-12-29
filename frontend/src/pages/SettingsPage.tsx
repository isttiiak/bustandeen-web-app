import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CARD } from '../components/bustanStyles.js';
import FreshStart from '../components/FreshStart.js';
import HomeLayoutEditor from '../components/home/HomeLayoutEditor.js';
import KazaDebtReset from '../components/KazaDebtReset.js';
import PreviewGate from '../components/PreviewGate.js';
import { HomeSpecialPicker } from '../components/settings/AppearancePickers.js';
import { DeleteAccountPanel } from '../components/settings/DeleteAccountPanel.js';
import HijriDateSetting from '../components/settings/HijriDateSetting.js';
import { LocationSetting } from '../components/settings/LocationSetting.js';
import { LookSettings } from '../components/settings/LookSettings.js';
import { MusafirSettings } from '../components/settings/MusafirSettings.js';
import { PrivacySettings, usePrivacyParts } from '../components/settings/PrivacySettings.js';
import { SettingsBackupControls } from '../components/settings/SettingsBackupControls.js';
import { SettingsDangerZone } from '../components/settings/SettingsDangerZone.js';
import { SettingsDayStartSection } from '../components/settings/SettingsDayStartSection.js';
import {
  isSettingsPage,
  SETTINGS_PAGES,
  type SettingsPageId,
} from '../components/settings/settingsPages.js';
import { SectionCard } from '../components/settings/settingsParts.js';
import { SettingsShell } from '../components/settings/SettingsShell.js';
import ZikrLibrarySection from '../components/ZikrLibrarySection.js';
import { useAuthStore } from '../store/useAuthStore.js';

function HomePage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  return (
    <>
      <SectionCard title={t('settings.main.special')}>
        <HomeSpecialPicker t={t} />
      </SectionCard>
      {/* A guest's Home has no quick sections or goals. */}
      {user && (
        <section className={`${CARD} p-4 sm:p-5`}>
          <HomeLayoutEditor />
        </section>
      )}
    </>
  );
}

function DatesPage() {
  const { t } = useTranslation();
  return (
    <>
      <SectionCard title={t('settings.main.hijri')} subtitle={t('settings.hijriSubtitle')}>
        <HijriDateSetting />
      </SectionCard>
      <SettingsDayStartSection />
    </>
  );
}

function FreshStartPage() {
  const { t } = useTranslation();
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  // Demo mode has no account to keep a start date on.
  if (isDemoMode)
    return (
      <p className={`${CARD} p-4 text-white/80 text-sm leading-relaxed`}>
        {t('settings.main.notInDemo')}
      </p>
    );
  return (
    <>
      <p className="px-1 text-white/75 text-sm leading-relaxed">{t('freshStart.sub')}</p>
      <section className={`${CARD} p-4 sm:p-5`}>
        <FreshStart withAll />
      </section>
      {/* Kaza debt: its own reset, never part of Reset all */}
      <section className={`${CARD} p-4 sm:p-5`}>
        <KazaDebtReset row />
      </section>
    </>
  );
}

const BODY: Record<SettingsPageId, () => ReactNode> = {
  location: () => <LocationSetting />,
  look: () => <LookSettings />,
  home: () => <HomePage />,
  musafir: () => <MusafirSettings />,
  dates: () => <DatesPage />,
  'zikr-library': () => (
    <section className={`${CARD} p-4 sm:p-5`}>
      <ZikrLibrarySection />
    </section>
  ),
  backup: () => <SettingsBackupControls />,
  'fresh-start': () => <FreshStartPage />,
  privacy: () => <PrivacySettings />,
  erase: () => (
    <>
      <SettingsDangerZone />
      <DeleteAccountPanel />
    </>
  ),
};

/** One small page of Settings (`/settings/look`, `/settings/backup`, …). */
export default function SettingsPage() {
  const { t } = useTranslation();
  const { page = '' } = useParams();
  const user = useAuthStore((s) => s.user);
  const privacy = usePrivacyParts();

  if (!isSettingsPage(page) || (page === 'privacy' && !privacy.titleKey))
    return <Navigate to="/settings" replace />;
  if (!user && !SETTINGS_PAGES[page].guest) return <PreviewGate />;

  const titleKey =
    page === 'privacy' && privacy.titleKey ? privacy.titleKey : SETTINGS_PAGES[page].titleKey;
  return (
    <SettingsShell>
      <div className="space-y-4 lg:space-y-6 pt-1 lg:pt-0">
        <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-white px-1 lg:px-0">
          {t(titleKey)}
        </h1>
        {BODY[page]()}
      </div>
    </SettingsShell>
  );
}
