import type { AdminUserDetail } from '../../hooks/useAdminUsers.js';
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { DeleteUserDialog } from './DeleteUserDialog.js';
import { ADMIN_INPUT_SM, BTN_DANGER } from './adminParts.js';
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from '../bustanStyles.js';
import { useDeleteUser, useDisableUser, useEnableUser } from '../../hooks/useAdminUsers.js';

/** Disable, enable and delete one account. An active admin login is protected. */
export function UserAccess({ user, onDeleted }: { user: AdminUserDetail; onDeleted: () => void }) {
  const { t } = useTranslation();
  const { uid } = user;
  const deleteUser = useDeleteUser();
  const disableUser = useDisableUser();
  const enableUser = useEnableUser();
  const [deleting, setDeleting] = useState(false);
  const [disableReason, setDisableReason] = useState('');
  const [showDisableForm, setShowDisableForm] = useState(false);

  const confirmDelete = (reason: string) => {
    setDeleting(false);
    deleteUser.mutate({ uid, reason: reason || undefined }, { onSuccess: onDeleted });
  };

  return (
    <>
      {user.admin?.active ? (
        <div className={`${CARD} p-4 space-y-2`}>
          <p className="text-white/70 text-sm">
            {t(
              'adminUserDetail.staffProtected',
              'This is an active admin login. Disabling or deleting it would also lock this admin out of the panel, so deactivate it under Accounts first.'
            )}
          </p>
          <Link to="/admin/accounts" className={BTN_SECONDARY}>
            {t('adminUserDetail.openAccounts', 'Open Accounts')}
          </Link>
        </div>
      ) : (
        <>
          <div className={`${CARD} p-4 space-y-3`}>
            <p className="text-white/70 text-sm">
              {user.disabled
                ? t(
                    'adminUserDetail.disabledDesc',
                    'This account is disabled. Sign-in is blocked everywhere, but no data was touched. Re-enabling restores access immediately.'
                  )
                : t(
                    'adminUserDetail.disableDesc',
                    'Blocks sign-in immediately without deleting any data. Reversible, unlike the permanent delete below. Use for abuse, not routine cleanup.'
                  )}
            </p>
            {user.disabled && user.disabledReason && (
              <p className="text-white/70 text-xs italic">
                {t('adminUserDetail.disabledReasonLabel', 'Reason:')} {user.disabledReason}
              </p>
            )}
            {user.disabled ? (
              <button
                onClick={() => enableUser.mutate(uid)}
                disabled={enableUser.isPending}
                className={`${BTN_PRIMARY} shrink-0`}
              >
                {enableUser.isPending ? '…' : t('adminUserDetail.enable', 'Re-enable account')}
              </button>
            ) : !showDisableForm ? (
              <button
                onClick={() => setShowDisableForm(true)}
                className={`${BTN_SECONDARY} shrink-0 !text-brand-gold`}
              >
                {t('adminUserDetail.disable', 'Disable account')}
              </button>
            ) : (
              <div className="space-y-2">
                <input
                  value={disableReason}
                  aria-label="Reason"
                  onChange={(e) => setDisableReason(e.target.value)}
                  placeholder={t(
                    'adminUserDetail.disableReasonPlaceholder',
                    'Reason (internal note, optional)'
                  )}
                  className={`${ADMIN_INPUT_SM} w-full`}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      disableUser.mutate(
                        { uid, reason: disableReason.trim() || undefined },
                        { onSuccess: () => setShowDisableForm(false) }
                      )
                    }
                    disabled={disableUser.isPending}
                    className={`${BTN_SECONDARY} !text-brand-gold !border-brand-gold/50`}
                  >
                    {disableUser.isPending
                      ? '…'
                      : t('adminUserDetail.confirmDisable', 'Confirm disable')}
                  </button>
                  <button onClick={() => setShowDisableForm(false)} className={BTN_SECONDARY}>
                    {t('adminZikr.cancel', 'Cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-card border border-red-400/40 bg-red-400/5 shadow-elev-2 p-4 space-y-3">
            <p className="text-white/70 text-sm">
              {t(
                'adminUserDetail.deleteDesc',
                'Permanently deletes this account and all of its data across every feature (zikr, salat, fasting, Quran, Rayhanah, etc.) and revokes their Firebase sign-in. Cannot be undone.'
              )}
            </p>
            <button
              onClick={() => setDeleting(true)}
              disabled={deleteUser.isPending}
              className={`${BTN_DANGER} !text-sm !px-4 !py-2.5 shrink-0`}
            >
              {deleteUser.isPending
                ? '…'
                : t('adminUserDetail.deleteAccount', 'Delete this account')}
            </button>
          </div>
        </>
      )}
      {deleting && (
        <DeleteUserDialog
          email={user.email}
          uid={uid}
          onCancel={() => setDeleting(false)}
          onDelete={confirmDelete}
        />
      )}
    </>
  );
}
