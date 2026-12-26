import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyIcon } from '@heroicons/react/24/outline';
import { PasswordField } from '../auth/authParts.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';
import AdminDialog from './AdminDialog.js';
import { useChangeAdminPassword, useEndOtherAdminSessions } from '../../hooks/useAdminAuth.js';
import { ADMIN_AUTH_MESSAGES, adminAuthProblem } from '../../utils/adminAuthProblem.js';
import { ADMIN_PASSWORD_MIN, passwordProblem } from '../../utils/adminPassword.js';

/** The buttons change when it worked; without this the focus would be lost. */
const focusNow = (el: HTMLElement | null) => el?.focus();

/** Change your own admin password (any admin). Other sign-ins end. */
export default function AdminPasswordDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const change = useChangeAdminPassword();
  const endOthers = useEndOtherAdminSessions();
  const othersEnded = change.data?.othersEnded || endOthers.isSuccess;
  const failure = change.isError ? adminAuthProblem(change.error) : null;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [tried, setTried] = useState(false);
  const problem = passwordProblem(current, next, repeat);

  const messages: Record<NonNullable<typeof problem>, string> = {
    missing: t('adminPassword.missing', 'Enter your current and new password.'),
    short: t('adminPassword.short', 'The new password needs at least {{min}} characters.', {
      min: ADMIN_PASSWORD_MIN,
    }),
    same: t('adminPassword.same', 'The new password is the same as the current one.'),
    mismatch: t('adminPassword.mismatch', 'The two new passwords are different.'),
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (problem) return;
    change.mutate({ current, next });
  };

  return (
    <AdminDialog
      title={t('adminPassword.title', 'Change your admin password')}
      icon={<KeyIcon className="w-5 h-5 text-brand-gold" aria-hidden="true" />}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        {change.isSuccess ? (
          <>
            {othersEnded ? (
              <p role="status" className="text-brand-emerald text-sm">
                {t(
                  'adminPassword.done',
                  'Password changed. Any other device signed in to the panel with this account has to sign in again.'
                )}
              </p>
            ) : (
              <>
                <p role="alert" className="text-white/80 text-sm">
                  {t(
                    'adminPassword.othersNotEnded',
                    'Password changed, and the new one works now. Your other sign-ins could not be ended, so another device may still be signed in.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => endOthers.mutate()}
                  disabled={endOthers.isPending}
                  className={`${BTN_SECONDARY} w-full justify-center`}
                >
                  {endOthers.isPending
                    ? '…'
                    : t('adminPassword.endOthers', 'Try again to end them')}
                </button>
                {endOthers.isError && (
                  <p role="alert" className="text-red-400 text-xs">
                    {t('adminPassword.endOthersFailed', 'That did not work. Please try again.')}
                  </p>
                )}
              </>
            )}
            <button
              ref={focusNow}
              type="button"
              onClick={onClose}
              className={`${BTN_PRIMARY} w-full justify-center`}
            >
              {t('adminPassword.close', 'Close')}
            </button>
          </>
        ) : (
          <>
            <PasswordField
              autoComplete="current-password"
              aria-label={t('adminPassword.current', 'Current password')}
              placeholder={t('adminPassword.current', 'Current password')}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
            <PasswordField
              autoComplete="new-password"
              aria-label={t('adminPassword.new', 'New password')}
              placeholder={t('adminPassword.new', 'New password')}
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
            <PasswordField
              autoComplete="new-password"
              aria-label={t('adminPassword.repeat', 'New password again')}
              placeholder={t('adminPassword.repeat', 'New password again')}
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
            />
            {tried && problem && (
              <p role="alert" className="text-red-400 text-xs">
                {messages[problem]}
              </p>
            )}
            {failure && (
              <p role="alert" className="text-red-400 text-xs">
                {failure === 'wrong'
                  ? t(
                      'adminPassword.failed',
                      'Your current password is not right. Your password was not changed.'
                    )
                  : ADMIN_AUTH_MESSAGES[failure]}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`${BTN_SECONDARY} flex-1 justify-center`}
              >
                {t('adminPassword.cancel', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={change.isPending}
                className={`${BTN_PRIMARY} flex-1 justify-center`}
              >
                {change.isPending ? '…' : t('adminPassword.save', 'Change password')}
              </button>
            </div>
          </>
        )}
      </form>
    </AdminDialog>
  );
}
