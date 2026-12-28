import { useState, type FormEvent } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';
import {
  useAdminInvites,
  useCancelInvite,
  useInviteAnsar,
  type AdminInvite,
} from '../../hooks/useAdminInvites.js';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import type { AnsarDomain } from '../../store/useAdminStore.js';
import { DOMAIN_LABELS } from '../../utils/adminAuditLabels.js';
import { actionErrorText } from '../../utils/adminErrors.js';
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from '../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_DANGER, BTN_SMALL } from './adminParts.js';
import { AreaPicker } from './AreaPicker.js';
import { CopyButton, Copyable } from './CopyButton.js';
import { FILTER_LABEL } from './Choice.js';
import { QueryState } from './QueryState.js';

const EMPTY = { email: '', displayName: '', ansarDomain: 'general' as AnsarDomain };

/** Invite an Ansar by email (N15), and the invitations still open. */
export function InviteAnsar() {
  const invites = useAdminInvites();
  const invite = useInviteAnsar();
  const cancel = useCancelInvite();
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const failure = invite.isError ? actionErrorText(invite.error) : null;

  const send = (input: typeof EMPTY) =>
    invite.mutate(
      { ...input, displayName: input.displayName.trim() },
      { onSuccess: () => setForm(null) }
    );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (form) send(form);
  };
  const sendAgain = (i: AdminInvite) =>
    send({ email: i.email, displayName: i.displayName ?? '', ansarDomain: i.ansarDomain });
  const askToCancel = async (i: AdminInvite) => {
    const yes = await askAdmin({
      title: 'Cancel this invitation?',
      message: `The link sent to ${i.email} stops working.`,
      confirmLabel: 'Cancel the invitation',
      danger: true,
    });
    if (yes) cancel.mutate(i.id);
  };

  return (
    <section className={`${CARD} p-4 sm:p-5 space-y-3`} aria-labelledby="invite-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="invite-title" className="font-display text-white font-bold text-base">
            Invite an Ansar
          </h2>
          <p className="text-sm text-white/80">
            They get a link by email, choose their own password, and can start. It works once, for
            48 hours.
          </p>
        </div>
        {!form && (
          <button type="button" onClick={() => setForm(EMPTY)} className={BTN_PRIMARY}>
            <PlusIcon className="w-4 h-4" aria-hidden="true" />
            Invite
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={submit} className="space-y-3 max-w-md">
          <label className={FILTER_LABEL}>
            <span className="block">Email</span>
            <input
              type="email"
              required
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={`${ADMIN_INPUT_SM} w-full min-h-[44px]`}
            />
          </label>
          <label className={FILTER_LABEL}>
            <span className="block">Name (they can change it)</span>
            <input
              maxLength={100}
              autoComplete="off"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className={`${ADMIN_INPUT_SM} w-full min-h-[44px]`}
            />
          </label>
          <AreaPicker
            value={form.ansarDomain}
            onChange={(ansarDomain) => setForm({ ...form, ansarDomain })}
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setForm(null)} className={BTN_SECONDARY}>
              Close
            </button>
            <button type="submit" disabled={invite.isPending} className={BTN_PRIMARY}>
              {invite.isPending ? 'Sending…' : 'Send the invitation'}
            </button>
          </div>
        </form>
      )}

      {failure && (
        <p role="alert" className="text-red-400 text-sm">
          {failure}
        </p>
      )}
      {invite.data && !invite.isPending && !invite.isError && (
        <div role="status" className="text-sm text-white/90">
          {invite.data.link ? (
            <>
              <p>
                The email to {invite.data.invite.email} did not go out. Send them this link
                yourself. It is shown only now, and whoever opens it gets the account.
              </p>
              <p className="mt-1 flex items-center gap-1">
                <span className="min-w-0 break-all font-mono text-xs">{invite.data.link}</span>
                <CopyButton text={invite.data.link} what="invitation link" />
              </p>
            </>
          ) : (
            <p>Invitation sent to {invite.data.invite.email}.</p>
          )}
        </div>
      )}

      <QueryState query={invites} what="the open invitations" />
      {!!invites.data?.length && (
        <ul aria-label="Open invitations" className="divide-y divide-brand-border">
          {invites.data.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0 text-sm">
                <p className="font-bold text-white">
                  <Copyable text={i.email} what="email address" />
                </p>
                <p className={`text-xs ${i.expired ? 'text-red-400' : 'text-white/80'}`}>
                  {DOMAIN_LABELS[i.ansarDomain]},{' '}
                  {i.expired
                    ? 'the link has expired'
                    : `works until ${new Date(i.expiresAt).toLocaleString()}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => sendAgain(i)}
                  disabled={invite.isPending}
                  aria-label={`Send again to ${i.email}`}
                  className={BTN_SMALL}
                >
                  Send again
                </button>
                <button
                  type="button"
                  onClick={() => void askToCancel(i)}
                  disabled={cancel.isPending}
                  aria-label={`Cancel the invitation to ${i.email}`}
                  className={BTN_DANGER}
                >
                  Cancel
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
