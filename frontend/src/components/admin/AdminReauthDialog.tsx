import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import { adminAuth } from '../../adminFirebase.js';
import { useAdminReauthStore } from '../../store/useAdminReauthStore.js';
import { PasswordField } from '../auth/authParts.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import AdminDialog from './AdminDialog.js';
import { ADMIN_AUTH_MESSAGES, adminAuthProblem } from '../../utils/adminAuthProblem.js';

/**
 * Password prompt for a protected admin action (see useAdminReauthStore).
 * A successful re-auth refreshes the admin token, so the repeated request
 * carries a fresh auth_time.
 */
export default function AdminReauthDialog() {
  const { t } = useTranslation();
  const open = useAdminReauthStore((s) => s.open);
  const staying = useAdminReauthStore((s) => s.reason) === 'stay';
  const settle = useAdminReauthStore((s) => s.settle);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const close = (ok: boolean) => {
    setPassword('');
    setError(null);
    settle(ok);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const user = adminAuth.currentUser;
    if (!user?.email || !password) return;
    setBusy(true);
    setError(null);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
      await user.getIdToken(true);
      close(true);
    } catch (err) {
      const problem = adminAuthProblem(err);
      setError(
        problem === 'wrong'
          ? t('adminReauth.wrong', 'That password did not work. Try again.')
          : ADMIN_AUTH_MESSAGES[problem]
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminDialog
      title={t('adminReauth.title', 'Confirm it is you')}
      icon={<LockClosedIcon className="w-5 h-5 text-brand-gold" aria-hidden="true" />}
      onClose={() => close(false)}
    >
      <form onSubmit={submit} className="space-y-3">
        <p className="text-white/80 text-sm leading-relaxed">
          {staying
            ? 'Enter your admin password to stay signed in for another 12 hours.'
            : t(
                'adminReauth.body',
                'This action is protected, so enter your admin password again. You will not be asked again for a few minutes.'
              )}
        </p>
        <PasswordField
          autoComplete="current-password"
          aria-label={t('adminReauth.password', 'Admin password')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          state={error ? 'bad' : undefined}
        />
        {error && (
          <p role="alert" className="text-red-400 text-xs">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => close(false)}
            className={`${BTN_SECONDARY} flex-1 justify-center`}
          >
            {t('adminReauth.cancel', 'Cancel')}
          </button>
          <button
            type="submit"
            disabled={busy || !password}
            className={`${BTN_PRIMARY} flex-1 justify-center`}
          >
            {busy ? '…' : t('adminReauth.confirm', 'Confirm')}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}
