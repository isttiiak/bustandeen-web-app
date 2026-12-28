import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { ArchiveBoxIcon } from '@heroicons/react/24/outline';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase.js';
import { useReopenAccount } from '../hooks/useUserProfile.js';
import { useAuthStore, type ClosedAccount } from '../store/useAuthStore.js';
import { formatLocaleDate } from '../utils/localeDate.js';
import { BTN_PRIMARY, BTN_SECONDARY } from './bustanStyles.js';

/**
 * Instead of the app, for someone signed in to an account that waits to be deleted.
 * Coming back is a button and never happens by itself: this may be an old session on
 * another device.
 */
export default function ClosedAccountGate({ account }: { account: ClosedAccount }) {
  const { t } = useTranslation();
  const reopen = useReopenAccount();
  const [leaving, setLeaving] = useState(false);
  const busy = reopen.isPending || reopen.isSuccess || leaving;
  const date = formatLocaleDate(new Date(account.deleteAfter), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const bringBack = () =>
    reopen.mutate(undefined, {
      // A fresh start: everything the app loads at sign-in was refused before.
      onSuccess: () => window.location.assign('/'),
      onError: () => toast.error(t('closedAccount.failed', { email: 'ansar@bustandeen.com' })),
    });

  const leave = async () => {
    setLeaving(true);
    try {
      await signOut(auth);
      useAuthStore.getState().setClosedAccount(null);
    } finally {
      setLeaving(false);
    }
  };

  return (
    <main id="main" className="flex-1 grid place-items-center bg-brand-void px-4 py-10">
      <div className="text-center space-y-5 max-w-sm w-full" data-testid="closed-account">
        <div className="mx-auto w-16 h-16 rounded-full grid place-items-center border border-brand-border bg-brand-deep shadow-elev-1">
          <ArchiveBoxIcon className="w-8 h-8 text-brand-gold" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">{t('closedAccount.title')}</h1>
        <p className="text-white/80 text-sm leading-relaxed">
          {account.canReopen
            ? t('closedAccount.body', { date })
            : t('closedAccount.bodyTeam', { date, email: 'ansar@bustandeen.com' })}
        </p>
        <div className="space-y-2">
          {account.canReopen && (
            <button
              type="button"
              onClick={bringBack}
              disabled={busy}
              className={`${BTN_PRIMARY} w-full justify-center`}
            >
              {t('closedAccount.reopen')}
            </button>
          )}
          <button
            type="button"
            onClick={() => void leave()}
            disabled={busy}
            className={`${BTN_SECONDARY} w-full justify-center`}
          >
            {t('closedAccount.signOut')}
          </button>
        </div>
      </div>
    </main>
  );
}
