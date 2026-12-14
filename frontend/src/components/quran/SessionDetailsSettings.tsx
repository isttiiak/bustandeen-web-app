import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import ConfirmDialog from '../ConfirmDialog.js';
import { useClearSessionDetails, useUpdateQuranProfile } from '../../hooks/useQuran.js';
import { SettingsToggleCard } from './SettingsToggleCard.js';

/** Privacy of the session history: keep what each session held, or only its time. */
export function SessionDetailsSettings({ on }: { on: boolean }) {
  const { t } = useTranslation();
  const update = useUpdateQuranProfile();
  const clear = useClearSessionDetails();
  const [confirming, setConfirming] = useState(false);
  // The choice shows at once; the server's answer follows.
  const shown = update.isPending ? (update.variables?.sessionDetails ?? on) : on;

  return (
    <div className="space-y-2">
      <SettingsToggleCard
        tone="sage"
        title={t('quranSettings.sessionDetailsTitle')}
        description={t('quranSettings.sessionDetailsDesc')}
        checked={shown}
        onChange={(next) =>
          update.mutate(
            { sessionDetails: next },
            { onError: () => toast.error(t('quranSettings.sessionDetailsFail')) }
          )
        }
      />
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-white/70 hover:text-white text-[11px] underline px-1 min-h-[44px]"
      >
        {t('quranSettings.clearDetails')}
      </button>
      <ConfirmDialog
        open={confirming}
        title={t('quranSettings.clearDetailsTitle')}
        message={t('quranSettings.clearDetailsMsg')}
        confirmLabel={t('quranSettings.clearDetailsYes')}
        onConfirm={() =>
          clear.mutate(undefined, {
            onSuccess: () => {
              toast.success(t('quranSettings.clearDetailsDone'));
              setConfirming(false);
            },
            onError: () => toast.error(t('quranSettings.sessionDetailsFail')),
          })
        }
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
