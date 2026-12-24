import { useState } from 'react';
import { m as motion } from 'framer-motion';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import AnimatedBackground from '../components/AnimatedBackground.js';
import { BTN_PRIMARY, CARD, OPTION_OFF, OPTION_ON } from '../components/bustanStyles.js';
import {
  ADMIN_INPUT_SM,
  AdminTitle,
  BTN_DANGER,
  BTN_SMALL,
  OPTION_CHIP,
  PILL_EMERALD,
  PILL_GOLD,
  PILL_MUTED,
} from '../components/admin/adminParts.js';
import Seo from '../components/Seo.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { useAdminDraft } from '../store/useAdminDraftStore.js';
import {
  defaultFeedbackSort,
  useAdminFeedback,
  useReplyFeedback,
  useMarkRepliedExternal,
  useArchiveFeedback,
  useDeleteFeedback,
  type AdminFeedbackMessage,
  type FeedbackSort,
  type FeedbackStatus,
} from '../hooks/useAdminFeedback.js';
import { AdminPager } from '../components/admin/AdminPager.js';
import { QueryState } from '../components/admin/QueryState.js';

const PAGE_SIZE = 50;

function FeedbackCard({ message }: { message: AdminFeedbackMessage }) {
  const { t } = useTranslation();
  const isServant = useAdminStore((s) => s.role) === 'servant';
  const reply = useReplyFeedback();
  const markRepliedExternal = useMarkRepliedExternal();
  const archive = useArchiveFeedback();
  const del = useDeleteFeedback();
  const [body, setBody] = useAdminDraft(`feedback:${message._id}`, '');
  const [replying, setReplying] = useState(body !== '');

  const sendReply = () => {
    if (!body.trim()) return;
    reply.mutate(
      { id: message._id, body: body.trim() },
      {
        onSuccess: () => {
          setReplying(false);
          setBody('');
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${CARD} p-4 space-y-3`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-bold text-sm">
            {message.name} <span className="text-white/70 font-normal">· {message.email}</span>
          </p>
          {message.category.length > 0 && (
            <p className="text-white/70 text-xs mt-0.5">{message.category.join(', ')}</p>
          )}
        </div>
        <span
          className={`shrink-0 uppercase tracking-wide ${
            message.status === 'open'
              ? PILL_GOLD
              : message.status === 'replied'
                ? PILL_EMERALD
                : PILL_MUTED
          }`}
        >
          {message.status}
        </span>
      </div>

      <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap">{message.message}</p>
      <p className="text-white/70 text-[11px]">
        {new Date(message.createdAt).toLocaleString()}
        {message.repliedBy &&
          `, ${t('adminFeedback.repliedBy', 'replied by')} ${message.repliedBy}`}
      </p>

      {!replying && (
        <div className="flex gap-2 pt-1">
          {message.status !== 'archived' && (
            <button onClick={() => setReplying(true)} className={BTN_PRIMARY}>
              {t('adminFeedback.reply', 'Reply')}
            </button>
          )}
          {message.status === 'open' && (
            <button
              onClick={async () => {
                const yes = await askAdmin({
                  title: 'Mark as replied?',
                  message:
                    'Only if you already answered them yourself, for example from the Zoho mail app. This does not send anything.',
                  confirmLabel: 'Mark replied',
                });
                if (yes) markRepliedExternal.mutate(message._id);
              }}
              className={BTN_SMALL}
              title={t(
                'adminFeedback.markRepliedTitle',
                'Use this if you already replied outside the admin panel'
              )}
            >
              {t('adminFeedback.markReplied', 'Mark replied (sent via Zoho)')}
            </button>
          )}
          {message.status !== 'archived' && (
            <button onClick={() => archive.mutate(message._id)} className={BTN_SMALL}>
              {t('adminFeedback.archive', 'Archive')}
            </button>
          )}
          {isServant && (
            <button
              onClick={async () => {
                const yes = await askAdmin({
                  title: 'Delete this message?',
                  message: `The message from ${message.name} is deleted for good. This cannot be undone.`,
                  confirmLabel: 'Delete',
                  danger: true,
                });
                if (yes) del.mutate(message._id);
              }}
              className={BTN_DANGER}
            >
              {t('adminFeedback.delete', 'Delete')}
            </button>
          )}
        </div>
      )}

      {replying && (
        <div className="space-y-2 pt-2 border-t border-brand-emerald/10">
          <textarea
            className={`${ADMIN_INPUT_SM} w-full`}
            rows={5}
            placeholder={t('adminFeedback.replyPlaceholder', 'Your reply…')}
            aria-label={t('adminFeedback.replyPlaceholder', 'Your reply…')}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex gap-2">
            <button onClick={sendReply} disabled={reply.isPending} className={BTN_PRIMARY}>
              {reply.isPending ? '…' : t('adminFeedback.send', 'Send reply')}
            </button>
            <button onClick={() => setReplying(false)} className={BTN_SMALL}>
              {t('adminZikr.cancel', 'Cancel')}
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function AdminFeedback() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('open');
  const [sort, setSort] = useState<FeedbackSort>(defaultFeedbackSort('open'));
  const [page, setPage] = useState(1);
  const query = useAdminFeedback(filter, page, PAGE_SIZE, sort);
  const data = query.data;

  return (
    <AnimatedBackground variant="dark">
      <Seo
        title={t('adminFeedback.seoTitle', 'Feedback Inbox')}
        description="Internal dashboard."
        path="/admin/feedback"
        index={false}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <AdminTitle
          icon={EnvelopeIcon}
          title={t('adminFeedback.title', 'Feedback')}
          subtitle={t('adminFeedback.subtitle', 'Read and answer messages.')}
        />

        <div className="flex flex-wrap gap-2">
          {(['open', 'replied', 'archived', 'all'] as const).map((s) => (
            <button
              key={s}
              onClick={() => {
                setFilter(s);
                setSort(defaultFeedbackSort(s));
                setPage(1);
              }}
              aria-pressed={filter === s}
              className={`${OPTION_CHIP} capitalize ${filter === s ? OPTION_ON : OPTION_OFF}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-white/70 text-xs">
            {data && `${data.total} message${data.total === 1 ? '' : 's'}`}
          </p>
          <button
            onClick={() => {
              setSort(sort === 'oldest' ? 'newest' : 'oldest');
              setPage(1);
            }}
            aria-pressed={sort === 'oldest'}
            className={`${OPTION_CHIP} ${sort === 'oldest' ? OPTION_ON : OPTION_OFF}`}
          >
            {t('adminFeedback.oldestFirst', 'Oldest first')}
          </button>
        </div>

        <div className="space-y-3">
          <QueryState
            query={query}
            what="the messages"
            empty={data?.messages.length === 0 && t('adminZikr.empty', 'Nothing here.')}
          />
          {data?.messages.map((m) => (
            <FeedbackCard key={m._id} message={m} />
          ))}
        </div>

        <AdminPager page={page} total={data?.total} limit={PAGE_SIZE} onPage={setPage} />
      </div>
    </AnimatedBackground>
  );
}
