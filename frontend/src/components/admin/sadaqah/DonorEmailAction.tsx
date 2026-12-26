import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { BTN_PRIMARY, BTN_SECONDARY } from '../../bustanStyles.js';
import { ADMIN_INPUT_SM, BTN_SMALL } from '../adminParts.js';
import AdminDialog from '../AdminDialog.js';
import { useDonorEmailDraft, useSendDonorEmail } from '../../../hooks/useAdminSadaqah.js';

export function DonorEmailAction({ email }: { email: string }) {
  const { t } = useTranslation();
  const draft = useDonorEmailDraft();
  const send = useSendDonorEmail();
  const [form, setForm] = useState<{ subject: string; body: string } | null>(null);

  const start = () => {
    draft.mutate(email, { onSuccess: (d) => setForm(d) });
  };
  const confirmSend = () => {
    if (!form) return;
    send.mutate(
      { email, subject: form.subject, body: form.body },
      {
        onSuccess: () => {
          setForm(null);
          toast.success(t('adminSadaqah.emailSent', 'Email sent.'));
        },
      }
    );
  };

  if (!form) {
    return (
      <button onClick={start} disabled={draft.isPending} className={BTN_SMALL}>
        {draft.isPending ? '…' : t('adminSadaqah.sendEmail', 'Send email')}
      </button>
    );
  }

  return (
    <AdminDialog
      title={`${t('adminSadaqah.emailTo', 'Email to')} ${email}`}
      // Escape must not throw away what was rewritten; Cancel still closes it.
      onClose={() => {
        if (form.subject === draft.data?.subject && form.body === draft.data?.body) setForm(null);
      }}
      wide
    >
      <p className="text-white/70 text-xs">
        {t(
          'adminSadaqah.emailEditableNote',
          'Prefilled: edit anything before sending. This is exactly what the donor receives.'
        )}
      </p>
      <input
        value={form.subject}
        aria-label="Subject"
        onChange={(e) => setForm((f) => (f ? { ...f, subject: e.target.value } : f))}
        className={`${ADMIN_INPUT_SM} w-full`}
      />
      <textarea
        value={form.body}
        aria-label="Message"
        onChange={(e) => setForm((f) => (f ? { ...f, body: e.target.value } : f))}
        rows={9}
        className={`${ADMIN_INPUT_SM} w-full font-mono`}
      />
      <div className="flex gap-2">
        <button onClick={confirmSend} disabled={send.isPending} className={BTN_PRIMARY}>
          {send.isPending ? '…' : t('adminSadaqah.confirmSendEmail', 'Send this email')}
        </button>
        <button onClick={() => setForm(null)} className={BTN_SECONDARY}>
          {t('adminZikr.cancel', 'Cancel')}
        </button>
      </div>
    </AdminDialog>
  );
}
