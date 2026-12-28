import { Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { LeafIcon } from '../components/icons/IslamicIcons.js';
import { LanguageRow, MusafirRows } from '../components/settings/EverydayRows.js';
import { FeatureTiles } from '../components/settings/FeatureTiles.js';
import { SettingsArch } from '../components/settings/SettingsArch.js';
import { SettingsShell } from '../components/settings/SettingsShell.js';
import { movedSettingsLink } from '../components/settings/settingsPages.js';
import { LinkRow, SettingsGroup } from '../components/settings/settingsParts.js';
import { useSettingsRows } from '../components/settings/useSettingsRows.js';
import { useAuthStore } from '../store/useAuthStore.js';

/** The main list: what is changed often sits here, the rest is one tap away. On a wide screen
 * the rail holds the rest, so only the everyday things and the shortcuts are left. */
export default function Settings() {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const user = useAuthStore((s) => s.user);
  const { location, app, library, data, erase } = useSettingsRows();

  const moved = movedSettingsLink(hash);
  if (moved) return <Navigate to={moved} replace />;

  const setup = user && (
    <LinkRow
      to="/welcome"
      Icon={LeafIcon}
      title={t('settings.setupAgain')}
      detail={t('settings.setupAgainDetail')}
    />
  );
  return (
    <SettingsShell>
      <div className="grid gap-5 lg:gap-8">
        <SettingsArch />
        <h1 className="hidden lg:block font-display text-3xl font-bold text-white">
          {t('settings.title')}
        </h1>

        <SettingsGroup title={t('settings.main.everyday')}>
          <LanguageRow />
          <LinkRow {...location} />
          <MusafirRows />
          {setup && <div className="hidden lg:block">{setup}</div>}
        </SettingsGroup>

        <div className="lg:hidden">
          <SettingsGroup title={t('settings.main.app')}>
            {app.map((row) => (
              <LinkRow key={row.to} {...row} />
            ))}
            {setup}
          </SettingsGroup>
        </div>

        <SettingsGroup title={t('settings.main.parts')}>
          <FeatureTiles />
          {library && (
            <div className="lg:hidden">
              <LinkRow {...library} />
            </div>
          )}
        </SettingsGroup>

        {data.length > 0 && (
          <div className="lg:hidden">
            <SettingsGroup title={t('settings.main.data')}>
              {data.map((row) => (
                <LinkRow key={row.to} {...row} />
              ))}
            </SettingsGroup>
          </div>
        )}

        {erase && (
          <div className="lg:hidden">
            <SettingsGroup>
              <LinkRow {...erase} danger />
            </SettingsGroup>
          </div>
        )}
      </div>
    </SettingsShell>
  );
}
