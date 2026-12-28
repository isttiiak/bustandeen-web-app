import type { ReactNode } from 'react';
import type { AdminUserDetail } from '../../hooks/useAdminUsers.js';
import type { EmailDraft } from '../../hooks/useEmailPreview.js';
import axios from 'axios';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmailPreview } from './EmailPreview.js';
import { useAdminDraft } from '../../store/useAdminDraftStore.js';
import { ADMIN_INPUT_SM } from './adminParts.js';
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from '../bustanStyles.js';
import {
  useWelcomeDraft,
  useSendWelcomeEmail,
  useReengagementDraft,
  useSendReengagementEmail,
  useSendCustomEmail,
} from '../../hooks/useAdminUsers.js';
import { daysInactive } from '../../utils/adminActivity.js';

/** Under a Send button: the email did not go out. The text stays in the form. */
function SendError({ error }: { error: unknown }) {
  if (!error) return null;
  const message = axios.isAxiosError(error)
    ? (error.response?.data as { error?: string } | undefined)?.error
    : undefined;
  return (
    <p role="alert" className="text-red-400 text-xs">
      {message ?? 'The email was not sent. Please try again.'}
    </p>
  );
}

type Form = { subject: string; body: string };

/** One kind of email: what it is and its button, then the text to edit, look at and send. */
function EmailCard({
  kind,
  form,
  setForm,
  uid,
  send,
  rows,
  start,
  note,
  placeholder,
  children,
}: {
  kind: EmailDraft['kind'];
  form: Form | null;
  setForm: (form: Form | null) => void;
  uid: string;
  send: ReturnType<typeof useSendCustomEmail>;
  rows: number;
  start: { label: string; busy?: boolean; onClick: () => void };
  /** Above the text, for one that starts filled in. */
  note?: string;
  placeholder?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={`${CARD} p-4 space-y-3`}>
      {!form ? (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          {children}
          <button
            onClick={start.onClick}
            disabled={start.busy}
            className={`${BTN_PRIMARY} shrink-0`}
          >
            {start.busy ? '…' : start.label}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {note && (
            <p className="text-white/70 text-[10px] uppercase tracking-wide font-bold">{note}</p>
          )}
          <input
            value={form.subject}
            aria-label="Subject"
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            placeholder={placeholder}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
          <textarea
            value={form.body}
            aria-label="Message"
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            rows={rows}
            className={`${ADMIN_INPUT_SM} w-full font-mono`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => send.mutate({ uid, ...form }, { onSuccess: () => setForm(null) })}
              disabled={send.isPending}
              className={BTN_PRIMARY}
            >
              {send.isPending ? '…' : t('adminUserDetail.confirmSend', 'Send this email')}
            </button>
            <button onClick={() => setForm(null)} className={BTN_SECONDARY}>
              {t('adminZikr.cancel', 'Cancel')}
            </button>
            <EmailPreview kind={kind} subject={form.subject} body={form.body} />
          </div>
        </div>
      )}
      <SendError error={send.error} />
      {send.isSuccess && (
        <p className="text-brand-emerald text-xs">{t('adminUserDetail.resendSent', 'Sent.')}</p>
      )}
    </div>
  );
}

/** The emails the Servant can send to one person: welcome, come back, their own words. */
export function UserEmails({ user }: { user: AdminUserDetail }) {
  const { t } = useTranslation();
  const { uid } = user;
  const welcomeDraft = useWelcomeDraft();
  const sendWelcome = useSendWelcomeEmail();
  const reengagementDraft = useReengagementDraft();
  const sendReengagement = useSendReengagementEmail();
  const sendCustomEmail = useSendCustomEmail();
  const [welcomeForm, setWelcomeForm] = useState<Form | null>(null);
  const [reengagementForm, setReengagementForm] = useState<Form | null>(null);
  const [customEmailForm, setCustomEmailForm] = useAdminDraft<Form | null>(
    `user-email:${uid}`,
    null
  );
  const count = daysInactive(user.lastActiveAt, user.createdAt);

  return (
    <>
      {/* The server refuses these two for an account that waits to be deleted. */}
      {!user.deleteAfter && (
        <>
          <EmailCard
            kind="founder"
            form={welcomeForm}
            setForm={setWelcomeForm}
            uid={uid}
            send={sendWelcome}
            rows={9}
            note={t(
              'adminUserDetail.welcomeEditable',
              'Editable draft: review and change anything before sending'
            )}
            start={{
              label: user.welcomeEmailSentAt
                ? t('adminUserDetail.resendWelcome', 'Resend welcome email')
                : t('adminUserDetail.sendWelcome', 'Send welcome email'),
              busy: welcomeDraft.isPending,
              onClick: () => welcomeDraft.mutate(uid, { onSuccess: setWelcomeForm }),
            }}
          >
            <p className="text-white/70 text-sm">
              {t(
                'adminUserDetail.welcomeDesc',
                "Welcome email is sent manually. You'll see and can edit the predefined text (e.g. to call out something specific to this person) before anything sends."
              )}
            </p>
          </EmailCard>

          {user.emailOptOutAt ? (
            <div className={`${CARD} p-4 space-y-3`}>
              <p className="text-white/70 text-sm">
                This person turned update emails off, so a re-engagement email cannot be sent.
                Replies and receipts still reach them.
              </p>
              <SendError error={sendReengagement.error} />
            </div>
          ) : (
            <EmailCard
              kind="reengagement"
              form={reengagementForm}
              setForm={setReengagementForm}
              uid={uid}
              send={sendReengagement}
              rows={7}
              note={t(
                'adminUserDetail.reengagementEditable',
                'Editable draft: review and change anything before sending'
              )}
              start={{
                label: t('adminUserDetail.draftReengagement', 'Draft re-engagement email'),
                busy: reengagementDraft.isPending,
                onClick: () => reengagementDraft.mutate(uid, { onSuccess: setReengagementForm }),
              }}
            >
              <div className="space-y-1">
                <p className="text-white/70 text-sm">
                  {t(
                    'adminUserDetail.reengagementDesc',
                    "It's been {{count}} days since this person was last active. Draft a gentle re-engagement email. You'll see and can edit the exact text before anything sends.",
                    { count }
                  )}
                </p>
                {count < 7 && (
                  <p className="text-brand-gold text-xs">
                    This person was here in the last 7 days, so they may not need this email.
                  </p>
                )}
                {user.reengagementEmailCount > 0 && (
                  <p className="text-white/70 text-xs">
                    {t(
                      'adminUserDetail.reengagementHistory',
                      "Already sent {{count}} times, most recently {{date}}. That doesn't mean they came back, so it's fine to send again.",
                      {
                        count: user.reengagementEmailCount,
                        date: new Date(user.reengagementEmailSentAt!).toLocaleDateString(),
                      }
                    )}
                  </p>
                )}
              </div>
            </EmailCard>
          )}
        </>
      )}

      <EmailCard
        kind="founder"
        form={customEmailForm}
        setForm={setCustomEmailForm}
        uid={uid}
        send={sendCustomEmail}
        rows={9}
        placeholder={t('adminUserDetail.customEmailSubject', 'Subject')}
        start={{
          label: t('adminUserDetail.composeCustom', 'Compose custom email'),
          onClick: () =>
            setCustomEmailForm({
              subject: '',
              body: `Assalamu Alaikum ${user.displayName || user.firstName || 'there'},\n\n\n\nBustandeen`,
            }),
        }}
      >
        <p className="text-white/70 text-sm">
          {t(
            'adminUserDetail.customEmailDesc',
            'Write a fully custom, one-off email to this person, not the welcome or re-engagement template.'
          )}
        </p>
      </EmailCard>
    </>
  );
}
