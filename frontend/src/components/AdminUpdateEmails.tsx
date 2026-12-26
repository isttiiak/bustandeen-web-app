import { useEffect, useMemo, useState } from 'react';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import {
  useUpdateEmailAudience,
  useUpdateEmailCampaigns,
  useSendUpdateEmail,
  type NotSetMode,
  type UpdateAudience,
} from '../hooks/useAdminUpdateEmails.js';
import { recipientsText, updateTextKey } from '../utils/updateAudience.js';
import { ADMIN_INPUT_SM } from './admin/adminParts.js';
import { EmailPreview } from './admin/EmailPreview.js';
import { UpdateRecipients } from './admin/UpdateRecipients.js';
import UpdateEmailRow, { errorText } from './admin/UpdateEmailRow.js';
import { BTN_PRIMARY, CARD } from './bustanStyles.js';
import { QueryState } from './admin/QueryState.js';

const NOT_TESTED: string[] = [];
/** Every message starts from the greeting and the closing lines. */
const blank = (trailer: string) => `Assalamu alaikum, Bustandeen family,\n\n\n\n${trailer}`;

export default function AdminUpdateEmails() {
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const audienceQuery = useUpdateEmailAudience();
  const audience = audienceQuery.data;
  const campaignsQuery = useUpdateEmailCampaigns();
  const campaigns = campaignsQuery.data;

  // Either a group (brothers / sisters / all) or a custom list of addresses.
  const [mode, setMode] = useAdminDraft<'group' | 'custom'>('update-mode', 'group');
  // Never chosen beforehand, and not kept with the text: a test must not go to
  // everyone because the page was opened again.
  const [aud, setAud] = useState<Exclude<UpdateAudience, 'custom'> | null>(null);
  // The texts that went out as a test since the panel was opened.
  const [tested, setTested] = useAdminDraft('update-tested', NOT_TESTED);
  const addTested = () => setTested((list) => [...list, updateTextKey(subject, body)]);
  const [notSetMode, setNotSetMode] = useState<NotSetMode>('skip');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [customText, setCustomText] = useAdminDraft('update-to', '');
  const [subject, setSubject] = useAdminDraft('update-subject', '');
  const [body, setBody] = useAdminDraft('update-body', '');
  const [error, setError] = useState('');
  const send = useSendUpdateEmail();

  const trailer = audience?.trailer ?? '';

  // Start every message from the standard greeting and closing lines.
  useEffect(() => {
    if (trailer && !body) setBody(blank(trailer));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only seed the empty form once the trailer has loaded
  }, [trailer]);

  const { validEmails, invalidEmails } = useMemo(() => {
    const parts = customText
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const unique = [...new Set(parts)];
    const ok = unique.filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    return { validEmails: ok, invalidEmails: unique.filter((e) => !ok.includes(e)) };
  }, [customText]);

  const recipientCount = useMemo(() => {
    if (mode === 'custom') return validEmails.length;
    if (!audience || !aud) return 0;
    const base =
      aud === 'brother'
        ? audience.brothers
        : aud === 'sister'
          ? audience.sisters
          : audience.brothers + audience.sisters;
    const extra =
      notSetMode === 'include' ? audience.notSet : notSetMode === 'selected' ? selected.size : 0;
    return base + extra;
  }, [mode, validEmails, audience, aud, notSetMode, selected]);

  // What is really sent: the server adds the closing lines when they are missing.
  const typed = body.trim();
  const tagline = trailer.split('\n').pop() ?? '';
  const length = typed.length + (tagline && !typed.endsWith(tagline) ? trailer.length + 2 : 0);
  const over = audience ? length - audience.maxLength : 0;

  const canSend =
    !!audience &&
    over <= 0 &&
    !!subject.trim() &&
    !!body.trim() &&
    recipientCount > 0 &&
    !(mode === 'custom' && invalidEmails.length > 0) &&
    !send.isPending;

  const askToSend = async () => {
    const people =
      mode === 'custom' || !aud
        ? recipientsText({ mode: 'custom', total: recipientCount })
        : recipientsText({
            mode: 'group',
            group: aud,
            notSetMode,
            notSet: notSetMode === 'include' ? (audience?.notSet ?? 0) : selected.size,
            total: recipientCount,
          });
    if (isServant && mode === 'group' && !tested.includes(updateTextKey(subject, body))) {
      const untested = await askAdmin({
        title: 'Send it without a test?',
        message: `This exact text was not sent as a test since you opened the panel. It is for ${people}. To test it first, use Preview and test, or Custom recipients.`,
        confirmLabel: 'Go on without a test',
        danger: true,
      });
      if (!untested) return;
    }
    const yes = await askAdmin(
      isServant
        ? {
            title: 'Send this update?',
            message: `It will be emailed from ${audience?.sender ?? 'ansar@bustandeen.com'} to ${people}. You can pause it, but an email that went out cannot be taken back.`,
            confirmLabel: 'Send',
          }
        : {
            title: 'Save this update for the Servant?',
            message: `It is for ${people}. Nothing is emailed until the Servant sends it. The text cannot be changed after this, only cancelled.`,
            confirmLabel: 'Save it',
          }
    );
    if (yes) doSend();
  };

  const doSend = () => {
    setError('');
    send.mutate(
      {
        subject: subject.trim(),
        body: body.trim(),
        ...(mode === 'custom'
          ? { customEmails: validEmails }
          : {
              audience: aud ?? undefined,
              notSetMode,
              selectedUids: notSetMode === 'selected' ? [...selected] : undefined,
            }),
      },
      {
        onSuccess: () => {
          // The group has it. A custom list is often a test before that, so its text stays.
          if (mode === 'custom') {
            addTested();
            return;
          }
          setAud(null);
          setSelected(new Set());
          setNotSetMode('skip');
          setSubject('');
          setBody(blank(trailer));
        },
        onError: (err) => {
          setError(
            errorText(
              err,
              'It may not have started. Look at the history below before you try again.'
            )
          );
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-white/70">
        Sends an update email from{' '}
        <b className="text-white/70">{audience?.sender ?? 'ansar@bustandeen.com'}</b> to the
        accounts you choose. Choose a group or type custom addresses (handy for a test send), then
        write the message. Everyone receives the same text, with their own link to stop these emails
        added at the end.{!isServant && ' You prepare it; only the Servant can send it.'}
      </p>

      <div className={`${CARD} p-4 space-y-4`}>
        <UpdateRecipients
          {...{
            audience,
            mode,
            setMode,
            aud,
            setAud,
            notSetMode,
            setNotSetMode,
            selected,
            setSelected,
            customText,
            setCustomText,
            validEmails,
            invalidEmails,
          }}
        />

        <div className="space-y-2">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            aria-label="Subject"
            maxLength={200}
            className={`${ADMIN_INPUT_SM} w-full`}
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={14}
            placeholder="Message"
            aria-label="Message"
            aria-describedby="update-email-length"
            className={`${ADMIN_INPUT_SM} w-full leading-relaxed`}
          />
          {audience && (
            <p
              id="update-email-length"
              className={`text-[11px] ${over > 0 ? 'text-red-300' : 'text-white/70'}`}
            >
              {length.toLocaleString('en')} of {audience.maxLength.toLocaleString('en')} characters,
              closing lines included
              {over > 0 ? `. Shorten it by ${over.toLocaleString('en')}.` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <QueryState query={audienceQuery} what="the recipients" />
          {audience && (
            <p className="text-white/70 text-xs">
              {mode === 'group' && !aud
                ? 'Choose who gets it'
                : `${recipientCount} recipient${recipientCount === 1 ? '' : 's'}`}
              {audience.optedOut > 0 &&
                `. ${audience.optedOut} turned update emails off and will not get it.`}
            </p>
          )}
          <EmailPreview kind="update" subject={subject} body={body} onTested={addTested} />
          <button onClick={askToSend} disabled={!canSend} className={BTN_PRIMARY}>
            {send.isPending ? 'Saving…' : isServant ? 'Send update' : 'Save for the Servant'}
          </button>
        </div>

        <p role="status" className="text-sm text-white/80">
          {send.isSuccess &&
            (isServant
              ? 'It is being sent. You can close this page; the progress is below.'
              : 'Saved below. Tell the Servant: it goes out when they send it.')}
        </p>
        {error && <p className="text-red-300 text-xs">{error}</p>}
      </div>

      <section className="space-y-3">
        <h2 className="text-white/80 font-bold text-sm uppercase tracking-widest">Sent updates</h2>
        <div className={`${CARD} p-4 space-y-3`}>
          <QueryState
            query={campaignsQuery}
            what="the sent updates"
            empty={campaigns?.length === 0 && 'No update emails sent yet.'}
          />
          {campaigns?.map((c) => (
            <UpdateEmailRow key={c._id} c={c} />
          ))}
        </div>
      </section>
    </div>
  );
}
