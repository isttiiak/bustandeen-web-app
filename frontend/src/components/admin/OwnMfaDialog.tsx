import { useState, type FormEvent } from 'react';
import { DevicePhoneMobileIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import { useOwnMfaChange } from '../../hooks/useAdminOwnAccount.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import AdminDialog from './AdminDialog.js';
import { ADMIN_INPUT_SM } from './adminParts.js';
import { BackupCodes } from './BackupCodes.js';
import { mfaErrorText } from './mfaErrorText.js';

export type OwnMfaAction = 'backup-codes' | 'remove';

const TEXT: Record<OwnMfaAction, { title: string; body: string; yes: string }> = {
  'backup-codes': {
    title: 'New backup codes',
    body: 'You get 8 new codes. The old ones stop working at once.',
    yes: 'Make new codes',
  },
  remove: {
    title: 'Remove your authenticator',
    body: 'For a new phone: remove this one, then set up the new one. Your backup codes stop working too.',
    yes: 'Remove',
  },
};

/** A change to your own second factor. It takes a code, so a stolen password
 *  alone cannot do it. */
export function OwnMfaDialog({ action, onClose }: { action: OwnMfaAction; onClose: () => void }) {
  const { t } = useTranslation();
  const change = useOwnMfaChange(action);
  const [code, setCode] = useState('');
  const { title, body, yes } = TEXT[action];
  const codes = change.data?.backupCodes;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    change.mutate(code.trim(), {
      onSuccess: (data) => {
        if (!data.backupCodes) onClose();
      },
      onError: () => setCode(''),
    });
  };

  return (
    <AdminDialog
      title={title}
      icon={<DevicePhoneMobileIcon className="w-5 h-5 text-brand-gold" aria-hidden="true" />}
      onClose={onClose}
    >
      {codes ? (
        <div className="space-y-3">
          <p role="status" className="text-sm text-white/80">
            Save these somewhere safe, away from your phone. Each one works once, and they are not
            shown again.
          </p>
          <BackupCodes codes={codes} />
          <button type="button" onClick={onClose} className={`${BTN_PRIMARY} w-full`}>
            I have saved them
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-white/80">{body}</p>
          <label className="block space-y-1 text-xs text-white/80">
            <span>Code from your authenticator app, or a backup code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={20}
              autoComplete="one-time-code"
              spellCheck={false}
              className={`${ADMIN_INPUT_SM} w-full min-h-[44px] font-mono`}
            />
          </label>
          {change.isError && (
            <p role="alert" className="text-red-400 text-xs">
              {mfaErrorText(change.error, t)}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${BTN_SECONDARY} flex-1`}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={change.isPending || code.trim().length < 6}
              className={`${BTN_PRIMARY} flex-1`}
            >
              {change.isPending ? 'Checking…' : yes}
            </button>
          </div>
        </form>
      )}
    </AdminDialog>
  );
}
