import { useTranslation } from 'react-i18next';
import { useSetEmailUpdates, useUserProfile } from '../../hooks/useUserProfile.js';
import { useAnalyticsConsent } from '../../hooks/useAnalyticsConsent.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { analyticsConfigured } from '../../utils/analytics.js';
import { writeConsent } from '../../utils/analyticsConsent.js';
import LoadFailed from '../LoadFailed.js';
import { loadFailed } from '../../utils/loadFailed.js';
import { SettingsGroup, SwitchRow } from './settingsParts.js';

/** What the page holds here: emails only for a real account (a guest or the demo gets none),
 * visit counting only where this build counts visits at all. `titleKey` is null with neither. */
export function usePrivacyParts() {
  const { user, isDemoMode } = useAuthStore();
  const emails = !!user && !isDemoMode;
  const visits = analyticsConfigured();
  const titleKey =
    emails && visits
      ? 'settings.main.privacy'
      : emails
        ? 'settings.emailSection'
        : visits
          ? 'settings.main.visits'
          : null;
  return { emails, visits, titleKey };
}

function EmailSwitch() {
  const { t } = useTranslation();
  // Fresh: the link in an email may have changed it since the last visit.
  const profile = useUserProfile({ fresh: true });
  const save = useSetEmailUpdates();
  if (loadFailed(profile))
    return (
      <div className="px-4">
        <LoadFailed plain message={t('settings.main.loadFailed')} queries={[profile]} />
      </div>
    );
  if (!profile.data)
    return (
      <div className="min-h-[60px] grid place-items-center">
        <span className="loading loading-spinner loading-sm text-brand-emerald" />
      </div>
    );
  // Shows the tapped side at once; a failed save falls back to what is stored.
  const on = save.isPending ? save.variables : profile.data.emailUpdates !== false;
  return (
    <div>
      <SwitchRow
        checked={on}
        onChange={(v) => save.mutate(v)}
        title={t('settings.emailUpdates')}
        detail={t('settings.emailUpdatesDetail')}
      />
      {save.isError && (
        <p role="alert" className="text-red-400 text-xs px-4 pb-3">
          {t('settings.emailUpdatesFailed')}
        </p>
      )}
    </div>
  );
}

/** Emails from us, and the counting of visits to public pages. */
export function PrivacySettings() {
  const { t } = useTranslation();
  const { emails, visits } = usePrivacyParts();
  const consent = useAnalyticsConsent();
  return (
    <SettingsGroup>
      {emails && <EmailSwitch />}
      {visits && (
        <SwitchRow
          checked={consent === 'granted'}
          onChange={(v) => writeConsent(v ? 'granted' : 'denied')}
          title={t('settings.analyticsCount')}
          detail={t('settings.analyticsCountDetail')}
        />
      )}
    </SettingsGroup>
  );
}
