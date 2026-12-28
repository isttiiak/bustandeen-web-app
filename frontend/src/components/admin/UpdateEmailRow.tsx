import { useState } from 'react';
import { askAdmin } from '../../store/useAdminConfirmStore.js';
import {
  useUpdateEmailCampaign,
  useUpdateEmailStep,
  type NotSetMode,
  type UpdateAudience,
  type UpdateEmailCampaignSummary,
} from '../../hooks/useAdminUpdateEmails.js';
import { useAdminStore } from '../../store/useAdminStore.js';
import { BTN_SMALL } from './adminParts.js';
import { QueryState } from './QueryState.js';
import { Copyable } from './CopyButton.js';

const AUDIENCE_LABEL: Record<UpdateAudience, string> = {
  brother: 'Brothers',
  sister: 'Sisters',
  all: 'All (brothers + sisters)',
  custom: 'Custom recipients',
};

const NOT_SET_LABEL: Record<NotSetMode, string> = {
  include: 'included',
  skip: 'skipped',
  selected: 'picked by hand',
};

/** The server's own message, or the given one. */
export const errorText = (err: unknown, fallback: string): string =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback;

const people = (n: number) => `${n} account${n === 1 ? '' : 's'}`;

/** One update in the history: how far it is, and what can be done with it. */
export default function UpdateEmailRow({ c }: { c: UpdateEmailCampaignSummary }) {
  const [open, setOpen] = useState(false);
  const detail = useUpdateEmailCampaign(open ? c._id : null);
  const step = useUpdateEmailStep(c._id);
  // An Ansar prepares and can stop a send; only the Servant starts one (D2).
  const isServant = useAdminStore((s) => s.role) === 'servant';

  const askToSend = async () => {
    const yes = await askAdmin({
      title: 'Send this update?',
      message: `"${c.subject}", prepared by ${c.createdBy}, will be emailed to ${people(c.pending)}: ${AUDIENCE_LABEL[c.audience]}. Read the text first, under See text and recipients. An email that went out cannot be taken back.`,
      confirmLabel: 'Send',
    });
    if (yes) step.mutate('send');
  };

  const askToResume = async () => {
    const yes = await askAdmin({
      title: 'Finish sending this update?',
      message: `"${c.subject}" was started on ${new Date(c.createdAt).toLocaleDateString()}. It will be emailed to the ${people(c.pending)} still waiting. This cannot be undone.`,
      confirmLabel: 'Resume sending',
    });
    if (yes) step.mutate('resume');
  };
  const askToCancel = async () => {
    const yes = await askAdmin({
      title: c.state === 'prepared' ? 'Cancel this update?' : 'Cancel the rest of this update?',
      message: `The ${people(c.pending)} still waiting will never get "${c.subject}".${c.sent ? ` The ${c.sent} already sent cannot be taken back.` : ''}`,
      confirmLabel: c.state === 'prepared' ? 'Cancel it' : 'Cancel the rest',
      danger: true,
    });
    if (yes) step.mutate('cancel');
  };

  return (
    <div className="border-b border-brand-border/60 pb-3 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-bold text-sm">{c.subject}</p>
          <p className="text-white/70 text-xs">
            {AUDIENCE_LABEL[c.audience]}
            {c.notSetMode ? `, not-set accounts ${NOT_SET_LABEL[c.notSetMode]}` : ''}
          </p>
          <p className="text-white/70 text-[10px] mt-0.5">
            {new Date(c.createdAt).toLocaleString()} by {c.createdBy}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs font-bold text-brand-emerald">
            {c.sent}/{c.total} sent
          </p>
          {c.pending > 0 && (
            <p className="text-[11px] text-brand-gold">
              {c.pending} {c.state === 'cancelled' ? 'not sent' : 'not sent yet'}
            </p>
          )}
          {c.skipped > 0 && <p className="text-[11px] text-white/70">{c.skipped} skipped</p>}
          {c.failed > 0 && <p className="text-[11px] text-red-300">{c.failed} failed</p>}
        </div>
      </div>
      {c.state === 'sending' && (
        <div
          role="progressbar"
          aria-label={`Sending ${c.subject}`}
          aria-valuemin={0}
          aria-valuemax={c.total}
          aria-valuenow={c.total - c.pending}
          className="mt-2 h-1.5 rounded-full bg-brand-border overflow-hidden"
        >
          <div
            className="h-full bg-brand-emerald transition-all"
            style={{ width: `${((c.total - c.pending) / c.total) * 100}%` }}
          />
        </div>
      )}
      {c.state !== 'done' && (
        <p className="mt-1 text-xs text-white/80">
          {c.state === 'prepared'
            ? isServant
              ? 'Prepared. It waits for you to send it.'
              : 'Prepared. It waits for the Servant to send it.'
            : c.state === 'sending'
              ? 'Sending. You can close this page.'
              : c.state === 'cancelled'
                ? 'Cancelled.'
                : c.pausedReason
                  ? `Paused by the server: ${c.pausedReason} See System & ops health before you resume.`
                  : 'Paused.'}
        </p>
      )}
      <div className="flex flex-wrap gap-2 mt-2">
        <button onClick={() => setOpen((v) => !v)} className={BTN_SMALL}>
          {open ? 'Hide text and recipients' : 'See text and recipients'}
        </button>
        {c.state === 'sending' && (
          <button
            onClick={() => step.mutate('pause')}
            disabled={step.isPending}
            className={BTN_SMALL}
          >
            Pause
          </button>
        )}
        {c.state === 'prepared' && isServant && (
          <button onClick={askToSend} disabled={step.isPending} className={BTN_SMALL}>
            Send
          </button>
        )}
        {c.state === 'paused' && isServant && (
          <button onClick={askToResume} disabled={step.isPending} className={BTN_SMALL}>
            Resume ({c.pending} left)
          </button>
        )}
        {['prepared', 'sending', 'paused'].includes(c.state) && (
          <button onClick={askToCancel} disabled={step.isPending} className={BTN_SMALL}>
            {c.state === 'prepared' ? 'Cancel it' : 'Cancel the rest'}
          </button>
        )}
        {isServant && c.failed > 0 && (c.state === 'done' || c.state === 'paused') && (
          <button
            onClick={() => step.mutate('retry-failed')}
            disabled={step.isPending}
            className={BTN_SMALL}
          >
            {c.state === 'paused' ? 'Resume and retry failed' : 'Retry failed'}
          </button>
        )}
      </div>
      {step.isError && (
        <p role="alert" className="mt-1 text-xs text-red-300">
          {errorText(step.error, 'That did not work. Try again in a minute.')}
        </p>
      )}
      {open && (
        <div className="mt-2 rounded-control bg-shade/20 p-3 space-y-2">
          <QueryState query={detail} what="the recipients" />
          {detail.data && (
            <>
              <pre className="whitespace-pre-wrap text-white/70 text-[11px] leading-relaxed font-sans max-h-40 overflow-y-auto">
                {detail.data.body}
              </pre>
              <ul className="max-h-56 overflow-y-auto divide-y divide-white/5">
                {detail.data.recipients.map((r) => (
                  <li key={r.uid} className="flex items-center justify-between gap-2 py-1 text-xs">
                    <span className="text-white/70 min-w-0">
                      {r.name || '(no name)'}{' '}
                      {r.email && <Copyable text={r.email} what="email address" />}
                    </span>
                    <span
                      className={
                        r.status === 'sent'
                          ? 'text-brand-emerald'
                          : r.status === 'failed'
                            ? 'text-red-300'
                            : 'text-white/70'
                      }
                    >
                      {r.status === 'skipped' && r.error ? `skipped: ${r.error}` : r.status}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
