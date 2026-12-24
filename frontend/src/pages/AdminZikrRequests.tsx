import { useState } from 'react';
import { m as motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { BTN_PRIMARY, CARD, OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import {
  ADMIN_INPUT_SM,
  AdminTitle,
  BTN_DANGER,
  BTN_SMALL,
  OPTION_CHIP,
} from '../components/admin/adminParts.js';
import { InboxStackIcon, SpeakerWaveIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import {
  useAdminZikrRequests,
  useZikrRequestEmailDraft,
  useApproveZikrRequest,
  useRejectZikrRequest,
  useReopenZikrRequest,
  useAdminZikrLibrary,
} from '../hooks/useAdminZikr.js';
import type { GlobalZikrCategory, ZikrRequest } from '../hooks/useZikrRequests.js';
import { safeHttpsUrl } from '../utils/safeHttpsUrl.js';
import { QueryState } from '../components/admin/QueryState.js';
import { CategorySelect } from '../components/admin/CategorySelect.js';
import { OneEntryNote } from '../components/admin/OneEntryNote.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import { ARABIC_TEXT } from '../components/admin/adminParts.js';
import { searchLibrary } from '../utils/librarySearch.js';
import { FieldError } from '../components/admin/FieldError.js';
import { LibraryItemRow } from '../components/admin/LibraryItemRow.js';
import { ZikrEntryFields } from '../components/admin/ZikrEntryFields.js';
import { focusField } from '../utils/focusField.js';
import { zikrEntryErrors } from '../utils/zikrEntry.js';
import { useListFilters } from '../hooks/useListFilters.js';
import { AdminPager } from '../components/admin/AdminPager.js';

const FILTERS = {
  status: ['pending', 'approved', 'rejected', 'all'],
  // One request, from a link in the audit log.
  id: /^[a-f0-9]{24}$/,
} as const;

type ReviewMode = 'idle' | 'approving' | 'rejecting';

function RequestCard({ request }: { request: ZikrRequest }) {
  const { t } = useTranslation();
  const draft = useZikrRequestEmailDraft();
  const approve = useApproveZikrRequest();
  const reject = useRejectZikrRequest();
  const reopen = useReopenZikrRequest();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const [mode, setMode] = useState<ReviewMode>('idle');
  const [emailText, setEmailText] = useState('');
  const [adminNote, setAdminNote] = useState('');

  // Admin can correct/complete anything the user submitted before it becomes
  // the canonical library entry — the request is a suggestion, not the
  // final text.
  const [form, setForm] = useState({
    name: request.name,
    arabic: request.arabic ?? '',
    transliteration: '',
    meaning: request.meaning ?? '',
    source: request.source ?? '',
    sourceUrl: request.sourceUrl ?? '',
    grade: '',
    virtue: '',
  });
  const [category, setCategory] = useState<GlobalZikrCategory>('uncategorized');
  const [tried, setTried] = useState(false);
  const formId = `request-${request._id}`;
  const errors = tried ? zikrEntryErrors(form) : {};
  const emailMissing = tried && !emailText.trim();
  const [audioAdded, setAudioAdded] = useState(false);

  const loadDraft = (type: 'approved' | 'rejected') =>
    draft.mutate({ id: request._id, type }, { onSuccess: (d) => setEmailText(d.body) });

  // Approve starts with the suggested email; Reject starts blank (sends
  // nothing) and the admin can insert the suggestion on purpose.
  const startReview = (type: 'approving' | 'rejecting') => {
    setMode(type);
    setEmailText('');
    if (type === 'approving') loadDraft('approved');
  };
  const cancel = () => {
    setMode('idle');
    setEmailText('');
    setAdminNote('');
    setAudioAdded(false);
    setTried(false);
  };

  // The review decision (approve/reject) always goes through regardless of
  // the email — this only warns the admin that the requester was never
  // actually notified, so they know to follow up.
  const afterDecision = (res: { emailSent: boolean }) => {
    if (res.emailSent) {
      toast.success(t('adminZikr.saved', 'Saved.'));
    } else {
      toast.error(
        t(
          'adminZikr.emailFailedWarning',
          'Saved, but the email to the requester failed to send. Check System & ops health.'
        )
      );
    }
  };

  const confirmApprove = () => {
    setTried(true);
    const [first] = Object.keys(zikrEntryErrors(form));
    const refused = first ?? (emailText.trim() ? null : 'email');
    if (refused) return focusField(document.getElementById(`${formId}-${refused}`));
    approve.mutate(
      { id: request._id, ...form, category, audioAdded, emailBody: emailText.trim() },
      { onSuccess: afterDecision }
    );
  };
  const confirmReject = () => {
    reject.mutate(
      {
        id: request._id,
        adminNote: adminNote.trim() || undefined,
        emailBody: emailText.trim() || undefined,
      },
      { onSuccess: afterDecision }
    );
  };

  const askToReopen = async () => {
    const yes = await askAdmin({
      title: `Reopen "${request.name}"?`,
      message:
        request.status === 'approved'
          ? 'It goes back to the queue and leaves the public library. No email is sent.'
          : 'It goes back to the queue. No email is sent.',
      confirmLabel: 'Reopen',
      danger: request.status === 'approved',
    });
    if (yes) reopen.mutate(request._id);
  };

  const sending = approve.isPending || reject.isPending;
  const isPending = request.status === 'pending';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${CARD} p-4 space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-bold text-sm">{request.name}</p>
          {request.userEmail && <p className="text-white/70 text-xs mt-0.5">{request.userEmail}</p>}
        </div>
        <span
          className={`shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full ${
            request.status === 'pending'
              ? 'bg-brand-gold/15 text-brand-gold'
              : request.status === 'approved'
                ? 'bg-brand-emerald/15 text-brand-emerald'
                : 'bg-red-400/15 text-red-400'
          }`}
        >
          {request.status}
        </span>
      </div>

      {request.arabic && (
        <p dir="rtl" lang="ar" className={ARABIC_TEXT}>
          {request.arabic}
        </p>
      )}
      {request.meaning && (
        <p className="text-white/70 text-xs leading-relaxed">{request.meaning}</p>
      )}
      {(request.source || request.sourceUrl) && (
        <a
          className="text-white/70 text-[10px] underline block"
          href={safeHttpsUrl(request.sourceUrl) ?? undefined}
          target="_blank"
          rel="noreferrer"
        >
          {request.source || request.sourceUrl}
        </a>
      )}
      {request.wantsAudio && (
        <p className="flex items-center gap-1.5 text-brand-gold text-[11px] font-bold">
          <SpeakerWaveIcon className="w-3.5 h-3.5" aria-hidden="true" />
          {t('adminZikr.wantsAudio', 'Requester would like an audio recitation for this')}
          {request.status === 'approved' &&
            (request.audioAdded
              ? ` · ${t('adminZikr.audioDone', 'audio added')}`
              : ` · ${t('adminZikr.audioNotYet', 'audio not added yet')}`)}
        </p>
      )}

      {isPending && request.possibleDuplicateOf && (
        <div className="rounded-control bg-brand-gold/10 border border-brand-gold/20 px-3 py-2">
          <p className="text-brand-gold text-[11px] font-bold">
            {t('adminZikr.possibleDuplicate', 'Possible duplicate')}
          </p>
          <p className="text-white/70 text-[11px] mt-0.5">
            {t('adminZikr.possibleDuplicateOf', 'Looks similar to an existing entry: "{{name}}"', {
              name: request.possibleDuplicateOf.name,
            })}
            {request.possibleDuplicateOfModel === 'GlobalZikrLibraryItem' && (
              <>
                {' '}
                <a
                  className="underline"
                  href={`/settings#zikr-lib-${request.possibleDuplicateOf._id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('adminZikr.viewExisting', 'View')}
                </a>
              </>
            )}
          </p>
        </div>
      )}

      {!isPending && request.adminNote && (
        <p className="text-white/70 text-[11px] italic">Note: {request.adminNote}</p>
      )}
      {!isPending && request.reviewedBy && (
        <p className="text-white/70 text-[11px]">
          {t('adminZikr.reviewedBy', 'Reviewed by')} {request.reviewedBy}
        </p>
      )}

      {!isPending && isServant && (
        <div className="flex items-center gap-2">
          <button
            onClick={askToReopen}
            disabled={reopen.isPending}
            className={BTN_SMALL}
            title={t(
              'adminZikr.reopenHint',
              'Back to the queue, for a decision taken by mistake. No email is sent.'
            )}
          >
            {t('adminZikr.reopen', 'Reopen')}
          </button>
        </div>
      )}

      {isPending && mode === 'idle' && (
        <div className="flex gap-2 pt-1">
          <button onClick={() => startReview('approving')} className={BTN_PRIMARY}>
            {t('adminZikr.approve', 'Review & approve')}
          </button>
          <button onClick={() => startReview('rejecting')} className={BTN_DANGER}>
            {request.possibleDuplicateOf
              ? t('adminZikr.rejectAsDuplicate', 'Reject as duplicate')
              : t('adminZikr.reject', 'Reject')}
          </button>
        </div>
      )}

      {mode === 'approving' && (
        <div className="space-y-2 pt-2 border-t border-brand-emerald/10">
          <p className="text-white/70 text-[10px] uppercase tracking-wide font-bold">
            {t('adminZikr.finalFields', 'Final library entry (edit as needed)')}
          </p>
          <ZikrEntryFields
            id={formId}
            value={form}
            errors={errors}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          />
          <CategorySelect value={category} onChange={setCategory} />
          <label className="flex items-start gap-2 text-white/70 text-xs pt-1">
            <input
              type="checkbox"
              className="checkbox checkbox-xs mt-0.5"
              checked={audioAdded}
              onChange={(e) => setAudioAdded(e.target.checked)}
            />
            <span>
              {t(
                'adminZikr.audioAddedCheck',
                'Audio recitation has been added to the app for this zikr'
              )}
              {request.wantsAudio && (
                <span className="text-brand-gold/70">
                  {' '}
                  ({t('adminZikr.audioRequested', 'requested')})
                </span>
              )}
              <span className="block text-white/70 text-[10px]">
                {t(
                  'adminZikr.audioAddedHint',
                  'Adds one line about the audio above the sign-off of the email.'
                )}
              </span>
            </span>
          </label>
          <label
            htmlFor={`${formId}-email`}
            className="block text-white/70 text-[10px] uppercase tracking-wide font-bold pt-1"
          >
            {t('adminZikr.emailToUser', 'Email to the requester (editable)')}
          </label>
          <textarea
            id={`${formId}-email`}
            aria-required
            aria-invalid={emailMissing}
            aria-describedby={emailMissing ? `${formId}-email-error` : undefined}
            className={`${ADMIN_INPUT_SM} w-full font-mono ${emailMissing ? '!border-red-400' : ''}`}
            rows={6}
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
          />
          <FieldError id={`${formId}-email-error`}>
            {emailMissing ? 'Write the email to the requester.' : undefined}
          </FieldError>
          <div className="flex gap-2 pt-1">
            <button onClick={confirmApprove} disabled={sending} className={BTN_PRIMARY}>
              {approve.isPending ? '…' : t('adminZikr.confirmApprove', 'Add to library & notify')}
            </button>
            <button onClick={cancel} className={BTN_SMALL}>
              {t('adminZikr.cancel', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      {mode === 'rejecting' && (
        <div className="space-y-2 pt-2 border-t border-brand-emerald/10">
          <input
            className={`${ADMIN_INPUT_SM} w-full`}
            placeholder={t('adminZikr.internalNote', 'Internal note (not sent)')}
            aria-label={t('adminZikr.internalNote', 'Internal note (not sent)')}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
          />
          <p className="text-white/70 text-[10px] uppercase tracking-wide font-bold">
            {t(
              'adminZikr.emailOptional',
              'Email to the requester (optional, leave blank to send nothing)'
            )}
          </p>
          <textarea
            className={`${ADMIN_INPUT_SM} w-full font-mono`}
            rows={5}
            aria-label={t('adminZikr.rejectEmailLabel', 'Email to the requester')}
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
          />
          {!emailText.trim() && (
            <button
              type="button"
              onClick={() => loadDraft('rejected')}
              disabled={draft.isPending}
              className={BTN_SMALL}
            >
              {draft.isPending ? '…' : t('adminZikr.insertDraft', 'Insert suggested email')}
            </button>
          )}
          <div className="flex gap-2 pt-1">
            <button onClick={confirmReject} disabled={sending} className={BTN_DANGER}>
              {reject.isPending
                ? '…'
                : emailText.trim()
                  ? t('adminZikr.confirmRejectEmail', 'Reject and send email')
                  : t('adminZikr.confirmRejectSilent', 'Reject without email')}
            </button>
            <button onClick={cancel} className={BTN_SMALL}>
              {t('adminZikr.cancel', 'Cancel')}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function ManageLibrarySection() {
  const { t } = useTranslation();
  const query = useAdminZikrLibrary();
  const [search, setSearch] = useAdminDraft('library-search', '');
  const shown = searchLibrary(query.data ?? [], search);

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-sm uppercase tracking-widest text-white/80">
        {t('adminZikrLibrary.title', 'Manage library')}
      </h2>
      <div className={`${CARD} p-4 space-y-3`}>
        <QueryState
          query={query}
          what="the library"
          empty={
            query.data?.length === 0 &&
            t('adminZikrLibrary.empty', 'No published library entries yet.')
          }
        />
        {!!query.data?.length && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, meaning or Arabic…"
              aria-label="Search the library"
              className={`${ADMIN_INPUT_SM} w-full max-w-xs`}
            />
            <p role="status" className="text-xs text-white/70">
              {shown.length} of {query.data.length}
            </p>
          </div>
        )}
        {shown.map((item) => (
          <LibraryItemRow key={item._id} item={item} />
        ))}
      </div>
    </section>
  );
}

export default function AdminZikrRequests() {
  const { t } = useTranslation();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const { filters, page, setFilters, setPage } = useListFilters(FILTERS);
  const { id } = filters;
  const filter = id ? 'all' : filters.status;
  const query = useAdminZikrRequests(filter === 'all' ? undefined : filter, page, id);
  const data = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminZikr.seoTitle', 'Zikr Requests Admin')}
        description="Internal dashboard."
        path="/admin/zikr-requests"
        index={false}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={InboxStackIcon}
          title={t('adminZikr.title', 'Zikr requests')}
          subtitle={t('adminZikr.subtitle', 'Approve or reject what people suggest.')}
        />

        {id ? (
          <OneEntryNote what="request" onShowAll={() => setFilters({ id: '' })} />
        ) : (
          <div className="flex flex-wrap gap-2">
            {FILTERS.status.map((s) => (
              <button
                key={s}
                onClick={() => setFilters({ status: s })}
                aria-pressed={filter === s}
                className={`${OPTION_CHIP} ${filter === s ? OPTION_ON : OPTION_OFF}`}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <QueryState
            query={query}
            what="the requests"
            empty={data?.requests.length === 0 && t('adminZikr.empty', 'Nothing here.')}
          />
          {data?.requests.map((r) => (
            <RequestCard key={r._id} request={r} />
          ))}
        </div>

        <AdminPager page={page} total={data?.total} limit={data?.limit ?? 50} onPage={setPage} />

        {isServant && <ManageLibrarySection />}
      </div>
    </AnimatedBackground>
  );
}
