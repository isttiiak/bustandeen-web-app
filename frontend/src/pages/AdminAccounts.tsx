import { useState, FormEvent } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { PlusIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import ConfirmDialog from '../components/ConfirmDialog.js';
import {
  ADMIN_INPUT_SM,
  AdminHero,
  BTN_DANGER,
  BTN_SMALL,
  OPTION_CHIP,
  PILL_EMERALD,
  PILL_GOLD,
  PILL_MUTED,
  TableScroll,
} from '../components/admin/adminParts.js';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  OPTION_OFF,
  OPTION_ON,
} from '../components/bustanStyles.js';
import { useAdminStore } from '../store/useAdminStore.js';
import {
  useAdminAccounts,
  useCreateAdminAccount,
  useSetAdminAccountActive,
  useSetAdminAccountDomain,
  useSendAdminPasswordReset,
  useResetAdminMfa,
  useAdminMfaPolicy,
  useSetAdminMfaPolicy,
  AdminAccountListItem,
  type AdminFirebaseLink,
} from '../hooks/useAdminAccounts.js';
import type { AnsarDomain } from '../store/useAdminStore.js';
import { QueryState } from '../components/admin/QueryState.js';

function AddAnsarForm() {
  const { t } = useTranslation();
  const create = useCreateAdminAccount();
  const [form, setForm] = useState({ email: '', password: '', displayName: '' });
  const [ansarDomain, setAnsarDomain] = useState<'sadaqah' | 'general'>('general');
  const [open, setOpen] = useState(false);
  const [linkNotice, setLinkNotice] = useState<{ email: string; link: AdminFirebaseLink } | null>(
    null
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.email || form.password.length < 8) return;
    const email = form.email.trim().toLowerCase();
    create.mutate(
      { ...form, role: 'ansar', ansarDomain },
      {
        onSuccess: (data) => {
          setLinkNotice(
            data.firebase === 'linked' || data.firebase === 'reclaimed'
              ? { email, link: data.firebase }
              : null
          );
          setForm({ email: '', password: '', displayName: '' });
          setAnsarDomain('general');
          setOpen(false);
        },
      }
    );
  };

  if (!open) {
    return (
      <div className="space-y-2">
        {linkNotice && (
          <p role="status" className="text-xs text-white/80 max-w-sm">
            {linkNotice.link === 'linked'
              ? t(
                  'adminAccounts.linkedExisting',
                  '{{email}} already had a verified Bustandeen account. It is now an Ansar and signs in to the panel with that account’s own password, not the one typed here.',
                  { email: linkNotice.email }
                )
              : t(
                  'adminAccounts.reclaimedExisting',
                  '{{email}} had an unverified Bustandeen account. Its password is now the one typed here and any old sign-ins were ended.',
                  { email: linkNotice.email }
                )}
          </p>
        )}
        <button
          onClick={() => {
            setLinkNotice(null);
            setOpen(true);
          }}
          className={BTN_PRIMARY}
        >
          <PlusIcon className="w-4 h-4" aria-hidden="true" />
          {t('adminAccounts.addAnsar', 'Add Ansar')}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 p-4 space-y-3 max-w-sm"
    >
      <input
        type="email"
        required
        value={form.email}
        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        placeholder={t('adminAccounts.emailPlaceholder', 'Ansar email')}
        aria-label={t('adminAccounts.emailPlaceholder', 'Ansar email')}
        className={`${ADMIN_INPUT_SM} w-full`}
      />
      <input
        value={form.displayName}
        onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
        placeholder={t('adminAccounts.namePlaceholder', 'Display name (optional)')}
        aria-label={t('adminAccounts.namePlaceholder', 'Display name (optional)')}
        className={`${ADMIN_INPUT_SM} w-full`}
      />
      <input
        type="password"
        required
        minLength={8}
        value={form.password}
        onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        placeholder={t('adminAccounts.passwordPlaceholder', 'Temporary password (min 8 chars)')}
        aria-label={t('adminAccounts.passwordPlaceholder', 'Temporary password (min 8 chars)')}
        className={`${ADMIN_INPUT_SM} w-full`}
      />
      <div>
        <p className="text-xs text-white/70 mb-1">
          {t('adminAccounts.domainLabel', 'Which area does this Ansar manage?')}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAnsarDomain('general')}
            aria-pressed={ansarDomain === 'general'}
            className={`${OPTION_CHIP} flex-1 justify-center ${ansarDomain === 'general' ? OPTION_ON : OPTION_OFF}`}
          >
            {t('adminAccounts.domainGeneral', 'General (zikr review, etc.)')}
          </button>
          <button
            type="button"
            onClick={() => setAnsarDomain('sadaqah')}
            aria-pressed={ansarDomain === 'sadaqah'}
            className={`${OPTION_CHIP} flex-1 justify-center ${ansarDomain === 'sadaqah' ? OPTION_ON : OPTION_OFF}`}
          >
            {t('adminAccounts.domainSadaqah', 'Sadaqah only')}
          </button>
        </div>
      </div>
      {create.isError && (
        <p className="text-red-400 text-xs">
          {t(
            'adminAccounts.createError',
            'Could not create this account. The email may already exist.'
          )}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={create.isPending} className={BTN_PRIMARY}>
          {create.isPending ? (
            <span className="loading loading-spinner loading-xs" aria-label="Creating" />
          ) : (
            t('adminAccounts.create', 'Create')
          )}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={BTN_SECONDARY}>
          {t('adminAccounts.cancel', 'Cancel')}
        </button>
      </div>
    </form>
  );
}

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

  const toggle = () => {
    const ok = window.confirm(
      on
        ? t(
            'adminAccounts.twoStepOffConfirm',
            'Turn two-step sign-in off for every admin? A password alone will open the panel until you turn it back on.'
          )
        : me?.mfaEnabled
          ? t(
              'adminAccounts.twoStepOnConfirm',
              'Turn two-step sign-in on for every admin? Each one needs their authenticator code at the next sign-in, and anyone without one sets it up first.'
            )
          : t(
              'adminAccounts.twoStepOnSetupConfirm',
              'Turn two-step sign-in on for every admin? You have no authenticator yet, so you set one up straight after this.'
            )
    );
    if (ok) setPolicy.mutate(!on);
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
  const isSelf = account.email === myEmail;
  // Both wait for a yes: the select keeps showing the current area until then.
  const [newDomain, setNewDomain] = useState<AnsarDomain>('general');
  const [confirmDomain, setConfirmDomain] = useState(false);
  const [confirmActive, setConfirmActive] = useState(false);
  const who = account.displayName ? `${account.displayName} (${account.email})` : account.email;

  return (
    <tr className="border-b border-brand-border/60 last:border-0">
      <td className="px-3 py-2 text-white/80">{account.email}</td>
      <td className="px-3 py-2">
        <span
          className={`${account.role === 'servant' ? PILL_GOLD : PILL_EMERALD} uppercase tracking-wide`}
        >
          {account.role === 'servant'
            ? t('adminGate.servant', 'Servant')
            : t('adminGate.ansar', 'Ansar')}
        </span>
      </td>
      <td className="px-3 py-2">
        {account.role === 'ansar' ? (
          <select
            value={account.ansarDomain ?? 'general'}
            onChange={(e) => {
              setNewDomain(e.target.value as AnsarDomain);
              setConfirmDomain(true);
            }}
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
      <td className="px-3 py-2 text-white/70">
        {account.active
          ? t('adminAccounts.active', 'Active')
          : t('adminAccounts.inactive', 'Deactivated')}
      </td>
      <td className="px-3 py-2 text-white/70">
        {account.mfaEnabled
          ? t('adminAccounts.mfaOn', 'On')
          : t('adminAccounts.mfaOff', 'Not set up')}
      </td>
      <td className="px-3 py-2 text-white/70">
        {account.lastActiveAt ? new Date(account.lastActiveAt).toLocaleString() : '-'}
      </td>
      <td className="px-3 py-2">
        {!isSelf && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setConfirmActive(true)}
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
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        'adminAccounts.resetMfaConfirm',
                        'Turn off their authenticator? They set up a new one at their next sign-in. Do this only if they lost their phone.'
                      )
                    )
                  ) {
                    resetMfa.mutate(account.id);
                  }
                }}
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
        <ConfirmDialog
          open={confirmActive}
          icon={<ShieldCheckIcon className="w-6 h-6" aria-hidden="true" />}
          title={
            account.active
              ? t('adminAccounts.deactivateTitle', 'Deactivate this admin?')
              : t('adminAccounts.reactivateTitle', 'Reactivate this admin?')
          }
          message={
            account.active
              ? t(
                  'adminAccounts.deactivateBody',
                  '{{who}} loses access to the panel at once, on every device. You can reactivate them later.',
                  { who }
                )
              : t(
                  'adminAccounts.reactivateBody',
                  '{{who}} can use the panel again after signing in.',
                  { who }
                )
          }
          confirmLabel={
            account.active
              ? t('adminAccounts.deactivate', 'Deactivate')
              : t('adminAccounts.reactivate', 'Reactivate')
          }
          onConfirm={() => {
            setConfirmActive(false);
            setActive.mutate({ id: account.id, active: !account.active });
          }}
          onCancel={() => setConfirmActive(false)}
        />
        <ConfirmDialog
          open={confirmDomain}
          icon={<ShieldCheckIcon className="w-6 h-6" aria-hidden="true" />}
          title={t('adminAccounts.areaTitle', 'Change what they manage?')}
          message={
            newDomain === 'sadaqah'
              ? t(
                  'adminAccounts.areaToSadaqah',
                  '{{who}} will review donations and expenses, and no longer see zikr requests, feedback and announcements.',
                  { who }
                )
              : t(
                  'adminAccounts.areaToGeneral',
                  '{{who}} will handle zikr requests, feedback and announcements, and no longer see donations and expenses.',
                  { who }
                )
          }
          confirmLabel={t('adminAccounts.areaConfirm', 'Change area')}
          onConfirm={() => {
            setConfirmDomain(false);
            setDomain.mutate({ id: account.id, ansarDomain: newDomain });
          }}
          onCancel={() => setConfirmDomain(false)}
        />
      </td>
    </tr>
  );
}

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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <AdminHero
          icon={ShieldCheckIcon}
          title={t('adminAccounts.title', 'Manage Ansars')}
          subtitle={t(
            'adminAccounts.subtitle',
            'Servant-only. Add a new Ansar, change which area they manage, or revoke an existing one. Every change takes effect immediately.'
          )}
        />

        <TwoStepCard accounts={accounts} />

        <AddAnsarForm />

        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-2 overflow-hidden">
          <TableScroll label="Admin accounts">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-white/70 text-xs uppercase tracking-wide border-b border-brand-border">
                  <th className="px-3 py-2">{t('adminAccounts.colEmail', 'Email')}</th>
                  <th className="px-3 py-2">{t('adminAccounts.colRole', 'Role')}</th>
                  <th className="px-3 py-2">{t('adminAccounts.colDomain', 'Domain')}</th>
                  <th className="px-3 py-2">{t('adminAccounts.colStatus', 'Status')}</th>
                  <th className="px-3 py-2">{t('adminAccounts.colMfa', 'Authenticator')}</th>
                  <th className="px-3 py-2">{t('adminAccounts.colLastActive', 'Last active')}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                <QueryState query={query} what="the accounts" colSpan={7} />
                {accounts?.map((a) => (
                  <AccountRow key={a.id} account={a} />
                ))}
              </tbody>
            </table>
          </TableScroll>
        </div>
      </div>
    </AnimatedBackground>
  );
}
