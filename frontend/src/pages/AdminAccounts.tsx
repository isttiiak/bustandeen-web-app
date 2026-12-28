import { useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { Copyable } from '../components/admin/CopyButton.js';
import { ShieldCheckIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import {
  ADMIN_INPUT_SM,
  AdminTitle,
  BTN_DANGER,
  BTN_SMALL,
  PILL_EMERALD,
  PILL_GOLD,
  PILL_MUTED,
} from '../components/admin/adminParts.js';
import { AdminTable } from '../components/admin/AdminTable.js';
import { CARD } from '../components/bustanStyles.js';
import { useAdminStore } from '../store/useAdminStore.js';
import {
  useAdminAccounts,
  useRenameAdminAccount,
  useSetAdminAccountActive,
  useSetAdminAccountDomain,
  useSendAdminPasswordReset,
  useResetAdminMfa,
  useAdminMfaPolicy,
  useSetAdminMfaPolicy,
  AdminAccountListItem,
} from '../hooks/useAdminAccounts.js';
import type { AnsarDomain } from '../store/useAdminStore.js';
import { InviteAnsar } from '../components/admin/InviteAnsar.js';
import { NameForm } from '../components/admin/NameForm.js';
import { QueryState } from '../components/admin/QueryState.js';

/**
 * T1.4: one switch for every admin. Off (the launch default) = password only,
 * handy during busy development; on = the authenticator code too. Set-up
 * authenticators are kept while it is off.
 */
function TwoStepCard({ accounts }: { accounts: AdminAccountListItem[] | undefined }) {
  const { t } = useTranslation();
  const myEmail = useAdminStore((s) => s.email);
  const startMfaSetup = useAdminStore((s) => s.startMfaSetup);
  const policyQuery = useAdminMfaPolicy();
  const policy = policyQuery.data;
  const setPolicy = useSetAdminMfaPolicy();
  const on = policy?.mfaRequired ?? false;
  const me = accounts?.find((a) => a.email === myEmail);
  const notSetUp = accounts?.filter((a) => a.active && !a.mfaEnabled).map((a) => a.email) ?? [];

  const toggle = async () => {
    const yes = await askAdmin(
      on
        ? {
            title: 'Turn two-step sign-in off for every admin?',
            message: 'A password alone will open the panel until you turn it back on.',
            confirmLabel: 'Turn off',
            danger: true,
          }
        : {
            title: 'Turn two-step sign-in on for every admin?',
            message: me?.mfaEnabled
              ? 'Each one needs their authenticator code at the next sign-in, and anyone without one sets it up first.'
              : 'You have no authenticator yet, so you set one up straight after this.',
            confirmLabel: 'Turn on',
          }
    );
    if (yes) setPolicy.mutate(!on);
  };

  return (
    <section className={`${CARD} p-4 sm:p-5 space-y-3`} aria-labelledby="two-step-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 id="two-step-title" className="font-display text-white font-bold text-base">
            {t('adminAccounts.twoStepTitle', 'Two-step sign-in')}{' '}
            {policy && (
              <span className={on ? PILL_EMERALD : PILL_MUTED}>
                {on ? t('adminAccounts.twoStepOn', 'On') : t('adminAccounts.twoStepOff', 'Off')}
              </span>
            )}
          </h2>
          <QueryState query={policyQuery} what="the two-step setting" />
          {policy && (
            <p className="text-sm text-white/80">
              {on
                ? t(
                    'adminAccounts.twoStepOnText',
                    'Every admin enters a code from their authenticator app after the password.'
                  )
                : t(
                    'adminAccounts.twoStepOffText',
                    'Admins sign in with the password only. Turn it on before the panel is used by others.'
                  )}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={!policy || setPolicy.isPending}
          aria-pressed={on}
          className={on ? BTN_DANGER : BTN_SMALL}
        >
          {setPolicy.isPending
            ? '…'
            : on
              ? t('adminAccounts.twoStepTurnOff', 'Turn off')
              : t('adminAccounts.twoStepTurnOn', 'Turn on')}
        </button>
      </div>
      {notSetUp.length > 0 && (
        <p className="text-xs text-white/70">
          {t('adminAccounts.twoStepNotSetUp', {
            defaultValue: 'No authenticator yet: {{emails}}.',
            emails: notSetUp.join(', '),
          })}
        </p>
      )}
      {policy && me && !me.mfaEnabled && !on && (
        <button type="button" onClick={startMfaSetup} className={BTN_SMALL}>
          {t('adminAccounts.setUpMine', 'Set up my authenticator now')}
        </button>
      )}
      {setPolicy.isError && (
        <p role="alert" className="text-red-400 text-xs">
          {t('adminAccounts.twoStepFailed', 'Could not change two-step sign-in.')}
        </p>
      )}
    </section>
  );
}

function AccountRow({ account }: { account: AdminAccountListItem }) {
  const { t } = useTranslation();
  const myEmail = useAdminStore((s) => s.email);
  const setActive = useSetAdminAccountActive();
  const setDomain = useSetAdminAccountDomain();
  const sendReset = useSendAdminPasswordReset();
  const resetMfa = useResetAdminMfa();
  const rename = useRenameAdminAccount();
  const [naming, setNaming] = useState(false);
  const isSelf = account.email === myEmail;
  const who = account.displayName ? `${account.displayName} (${account.email})` : account.email;

  const changeActive = async () => {
    const yes = await askAdmin(
      account.active
        ? {
            title: 'Deactivate this admin?',
            message: `${who} loses access to the panel at once, on every device. You can reactivate them later.`,
            confirmLabel: 'Deactivate',
            danger: true,
          }
        : {
            title: 'Reactivate this admin?',
            message: `${who} can use the panel again after signing in.`,
            confirmLabel: 'Reactivate',
          }
    );
    if (yes) setActive.mutate({ id: account.id, active: !account.active });
  };

  // The select keeps showing the current area until the answer is yes.
  const changeArea = async (ansarDomain: AnsarDomain) => {
    const yes = await askAdmin({
      title: 'Change what they manage?',
      message:
        ansarDomain === 'sadaqah'
          ? `${who} will review donations and expenses, and no longer see zikr requests, feedback and announcements.`
          : `${who} will handle zikr requests, feedback and announcements, and no longer see donations and expenses.`,
      confirmLabel: 'Change area',
    });
    if (yes) setDomain.mutate({ id: account.id, ansarDomain });
  };

  const removeAuthenticator = async () => {
    const yes = await askAdmin({
      title: 'Turn off their authenticator?',
      message: `${who} sets up a new one at their next sign-in. Do this only if they lost their phone.`,
      confirmLabel: 'Turn off',
      danger: true,
    });
    if (yes) resetMfa.mutate(account.id);
  };

  return (
    <tr className="border-b border-brand-border/60 last:border-0">
      <td className="px-3 py-2 text-white/80">
        {account.displayName && !naming && (
          <span className="block font-bold text-white">{account.displayName}</span>
        )}
        <Copyable text={account.email} what="email address" />
        {naming && (
          <div className="mt-2">
            <NameForm
              label={`Name of ${account.email}`}
              start={account.displayName ?? ''}
              busy={rename.isPending}
              onSave={(displayName) =>
                rename.mutate(
                  { id: account.id, displayName },
                  { onSuccess: () => setNaming(false) }
                )
              }
            />
          </div>
        )}
      </td>
      <td data-label="Role" className="px-3 py-2">
        <span
          className={`${account.role === 'servant' ? PILL_GOLD : PILL_EMERALD} uppercase tracking-wide`}
        >
          {account.role === 'servant'
            ? t('adminGate.servant', 'Servant')
            : t('adminGate.ansar', 'Ansar')}
        </span>
        {account.spare && <span className={`${PILL_MUTED} ml-1`}>Spare</span>}
      </td>
      <td data-label="Domain" className="px-3 py-2">
        {account.role === 'ansar' ? (
          <select
            value={account.ansarDomain ?? 'general'}
            onChange={(e) => void changeArea(e.target.value as AnsarDomain)}
            disabled={setDomain.isPending}
            aria-label={t('adminAccounts.colDomain', 'Domain')}
            className={`${ADMIN_INPUT_SM} !py-1 text-xs disabled:opacity-50`}
          >
            <option value="general">{t('adminAccounts.domainGeneralBadge', 'General')}</option>
            <option value="sadaqah">{t('adminAccounts.domainSadaqahBadge', 'Sadaqah')}</option>
          </select>
        ) : (
          <span className="text-white/70 text-xs">
            {t('adminAccounts.allAccess', 'All access')}
          </span>
        )}
      </td>
      <td data-label="Status" className="px-3 py-2 text-white/70">
        {account.active
          ? t('adminAccounts.active', 'Active')
          : t('adminAccounts.inactive', 'Deactivated')}
      </td>
      <td data-label="Authenticator" className="px-3 py-2 text-white/70">
        {account.mfaEnabled
          ? t('adminAccounts.mfaOn', 'On')
          : t('adminAccounts.mfaOff', 'Not set up')}
      </td>
      <td data-label="Last active" className="px-3 py-2 text-white/70">
        {account.lastActiveAt ? new Date(account.lastActiveAt).toLocaleString() : '-'}
      </td>
      <td className="px-3 py-2">
        {!isSelf && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNaming((on) => !on)}
              aria-expanded={naming}
              className={BTN_SMALL}
            >
              {naming ? 'Close name' : 'Edit name'}
            </button>
            <button
              onClick={changeActive}
              disabled={setActive.isPending}
              className={account.active ? BTN_DANGER : BTN_SMALL}
            >
              {account.active
                ? t('adminAccounts.deactivate', 'Deactivate')
                : t('adminAccounts.reactivate', 'Reactivate')}
            </button>
            {account.active && (
              <button
                onClick={() => sendReset.mutate(account.id)}
                disabled={sendReset.isPending || sendReset.isSuccess}
                className={BTN_SMALL}
                title={t('adminAccounts.sendResetHint', 'Emails them a link to set a new password')}
              >
                {sendReset.isSuccess
                  ? t('adminAccounts.resetSent', 'Reset link sent')
                  : sendReset.isPending
                    ? '…'
                    : t('adminAccounts.sendReset', 'Send reset link')}
              </button>
            )}
            {account.mfaEnabled && (
              <button
                onClick={removeAuthenticator}
                disabled={resetMfa.isPending}
                className={BTN_SMALL}
                title={t(
                  'adminAccounts.resetMfaHint',
                  'For a lost phone: they set up a new authenticator at their next sign-in'
                )}
              >
                {resetMfa.isPending ? '…' : t('adminAccounts.resetMfa', 'Reset authenticator')}
              </button>
            )}
            {resetMfa.isError && (
              <span role="alert" className="text-red-400 text-xs">
                {t('adminAccounts.resetMfaFailed', 'Could not reset the authenticator.')}
              </span>
            )}
            {sendReset.isError && (
              <span role="alert" className="text-red-400 text-xs">
                {axios.isAxiosError(sendReset.error) && sendReset.error.response?.data?.error
                  ? String(sendReset.error.response.data.error)
                  : t('adminAccounts.resetFailed', 'Could not send the link.')}
              </span>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

const COLUMNS = [
  { label: 'Email' },
  { label: 'Role' },
  { label: 'Domain' },
  { label: 'Status' },
  { label: 'Authenticator' },
  { label: 'Last active' },
  {},
];

export default function AdminAccounts() {
  const { t } = useTranslation();
  const query = useAdminAccounts();
  const accounts = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminAccounts.seoTitle', 'Manage Ansars')}
        description="Internal dashboard."
        path="/admin/accounts"
        index={false}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={ShieldCheckIcon}
          title={t('adminAccounts.title', 'Ansars')}
          subtitle={t(
            'adminAccounts.subtitle',
            'Servant-only. Invite an Ansar, change what they manage, or end their access. Every change takes effect immediately.'
          )}
        />

        <TwoStepCard accounts={accounts} />

        {accounts && !accounts.some((a) => a.spare && a.active) && (
          <section className={`${CARD} p-4 sm:p-5 space-y-1`} aria-labelledby="spare-title">
            <h2 id="spare-title" className="font-display text-white font-bold text-base">
              No spare Servant yet
            </h2>
            <p className="text-sm text-white/80">
              If the Servant cannot sign in, nobody can manage the panel. A spare account, sealed in
              an envelope with someone you trust, solves that. It is made from the command line
              only: ops/recovery/README.md in the code has the steps.
            </p>
          </section>
        )}

        <InviteAnsar />

        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 overflow-hidden">
          <AdminTable label="Admin accounts" columns={COLUMNS}>
            <QueryState query={query} what="the accounts" colSpan={7} />
            {accounts?.map((a) => (
              <AccountRow key={a.id} account={a} />
            ))}
          </AdminTable>
        </div>
      </div>
    </AnimatedBackground>
  );
}
