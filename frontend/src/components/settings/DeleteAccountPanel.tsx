import { useTranslation } from 'react-i18next';
import { BTN_DANGER, BTN_QUIET } from './settingsParts.js';
import { useAccountDeletion } from './useAccountDeletion.js';
import { useScrollToHash } from '../../hooks/useScrollToHash.js';

/** One of the two ways to delete. */
function WayToDelete({
  checked,
  onChoose,
  title,
  body,
}: {
  checked: boolean;
  onChoose: () => void;
  title: string;
  body: string;
}) {
  return (
    <label
      className={`flex gap-3 rounded-control border p-3 cursor-pointer ${
        checked ? 'border-red-400/60 bg-red-500/[0.08]' : 'border-brand-border'
      }`}
    >
      <input
        type="radio"
        name="delete-account-way"
        checked={checked}
        onChange={onChoose}
        className="radio radio-sm mt-0.5 shrink-0"
      />
      <span className="min-w-0">
        <span className="block text-white text-sm font-bold">{title}</span>
        <span className="block text-white/80 text-xs leading-relaxed mt-0.5">{body}</span>
      </span>
    </label>
  );
}

/** Delete the whole account: now or after 30 days, then verify it is really you. */
export function DeleteAccountPanel() {
  const { t } = useTranslation();
  const {
    deleteNow,
    setDeleteNow,
    deleteAccountStep,
    setDeleteAccountStep,
    reauthPassword,
    setReauthPassword,
    reauthError,
    setReauthError,
    reauthBusy,
    reauthMethod,
    setReauthMethod,
    hasPasswordProvider,
    canChooseReauthMethod,
    reauthWithPassword,
    reauthWithGoogle,
  } = useAccountDeletion();
  // /settings/erase#delete-account (the link on the public /delete-account page)
  const panelRef = useScrollToHash('delete-account');
  return (
    <div
      ref={panelRef}
      className="rounded-card border border-red-400/40 bg-red-500/[0.06] p-4 sm:p-5"
    >
      <h2 className="font-display text-red-400 font-bold text-base mb-1">
        {t('settings.deleteAccount', 'Delete account')}
      </h2>
      <p className="text-white/75 text-xs leading-relaxed mb-3">
        {t('settings.deleteAccountDetail')}
      </p>
      {deleteAccountStep === 'idle' && (
        <button onClick={() => setDeleteAccountStep('confirm')} className={BTN_DANGER}>
          {t('settings.deleteAccount', 'Delete account')}
        </button>
      )}
      {deleteAccountStep === 'confirm' && (
        <div className="space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-white text-xs font-semibold mb-2">
              {t('settings.deleteAccountConfirm')}
            </legend>
            <WayToDelete
              checked={!deleteNow}
              onChoose={() => setDeleteNow(false)}
              title={t('settings.deleteLaterTitle')}
              body={t('settings.deleteLaterBody')}
            />
            <WayToDelete
              checked={deleteNow}
              onChoose={() => setDeleteNow(true)}
              title={t('settings.deleteNowTitle')}
              body={t('settings.deleteNowBody')}
            />
          </fieldset>
          <div className="flex gap-2 items-center flex-wrap">
            <button
              onClick={() => {
                setReauthError(null);
                setDeleteAccountStep('reauth');
              }}
              className={BTN_DANGER}
            >
              {deleteNow ? t('settings.yesDeleteAccount') : t('settings.yesCloseAccount')}
            </button>
            <button onClick={() => setDeleteAccountStep('idle')} className={BTN_QUIET}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
      {deleteAccountStep === 'reauth' && (
        <div className="space-y-2">
          <p className="text-white/85 text-xs">{t('settings.reauthPrompt')}</p>
          {canChooseReauthMethod && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setReauthMethod('password')}
                aria-pressed={reauthMethod === 'password'}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${reauthMethod === 'password' ? 'bg-red-600 border-red-600 text-on-color' : 'bg-brand-surface/50 border-brand-border text-white/75'}`}
              >
                {t('settings.reauthMethodPassword', 'Password')}
              </button>
              <button
                type="button"
                onClick={() => setReauthMethod('google')}
                aria-pressed={reauthMethod === 'google'}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${reauthMethod === 'google' ? 'bg-red-600 border-red-600 text-on-color' : 'bg-brand-surface/50 border-brand-border text-white/75'}`}
              >
                {t('settings.reauthMethodGoogle', 'Google')}
              </button>
            </div>
          )}
          {(canChooseReauthMethod ? reauthMethod === 'password' : hasPasswordProvider) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void reauthWithPassword();
              }}
              className="flex gap-2 items-center flex-wrap"
            >
              <input
                type="password"
                // eslint-disable-next-line jsx-a11y-x/no-autofocus -- appears after the user asks to confirm deletion
                autoFocus
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
                placeholder={t('settings.reauthPasswordPlaceholder', 'Your password')}
                className="w-44 rounded-control border border-red-400/40 bg-shade/30 px-3 py-1.5 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-red-400"
                disabled={reauthBusy}
              />
              <button type="submit" disabled={reauthBusy || !reauthPassword} className={BTN_DANGER}>
                {reauthBusy ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  t(deleteNow ? 'settings.reauthAndDelete' : 'settings.reauthAndClose')
                )}
              </button>
            </form>
          ) : (
            <button
              onClick={() => void reauthWithGoogle()}
              disabled={reauthBusy}
              className={BTN_DANGER}
            >
              {reauthBusy ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                t(deleteNow ? 'settings.reauthWithGoogle' : 'settings.reauthCloseWithGoogle')
              )}
            </button>
          )}
          {reauthError && <p className="text-red-400 text-xs font-semibold">{reauthError}</p>}
          <button
            onClick={() => {
              setReauthPassword('');
              setReauthError(null);
              setDeleteAccountStep('idle');
            }}
            className={BTN_QUIET}
          >
            {t('common.cancel')}
          </button>
        </div>
      )}
      {deleteAccountStep === 'deleting' && (
        <span className="loading loading-spinner loading-sm text-red-400" />
      )}
    </div>
  );
}
