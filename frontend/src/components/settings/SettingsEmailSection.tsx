import { useTranslation } from 'react-i18next';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { useSetEmailUpdates, useUserProfile } from '../../hooks/useUserProfile.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { SectionCard, Toggle } from './settingsParts.js';

/** Emails from us: only for a real account (a guest or the demo gets none). */
export function SettingsEmailSection() {
  const { t } = useTranslation();
  const { user, isDemoMode } = useAuthStore();
  // Fresh: the link in an email may have changed it since the last visit.
  const profile = useUserProfile({ fresh: true });
  const save = useSetEmailUpdates();
  if (!user || isDemoMode || !profile.data) return null;

  // Shows the tapped side at once; a failed save falls back to what is stored.
  const on = save.isPending ? save.variables : profile.data.emailUpdates !== false;
  return (
    <SectionCard
      icon={<EnvelopeIcon className="w-5 h-5 text-brand-emerald" />}
      title={t('settings.emailSection')}
      delay={0.24}
    >
      <Toggle
        checked={on}
        onChange={(v) => save.mutate(v)}
        title={t('settings.emailUpdates')}
        detail={t('settings.emailUpdatesDetail')}
      />
      {save.isError && (
        <p role="alert" className="text-red-400 text-xs mt-2">
          {t('settings.emailUpdatesFailed')}
        </p>
      )}
    </SectionCard>
  );
}
